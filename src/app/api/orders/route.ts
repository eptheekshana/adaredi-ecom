import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ALL_CHECKOUT_PAYMENT_METHODS,
  calculateShippingFee,
  EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID,
  EXTRA_PILLOWCASE_SLUG,
  isBnplPayment,
  MAX_EXTRA_PILLOWCASES_PER_DESIGN,
  normalizeEnabledPaymentMethods,
  requiresPaymentVerification,
} from "@/lib/commerce";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";
import { sendOrderPlacedEmails } from "@/server/email";
import { evaluatePromoCode } from "@/server/promo";
import type { Order, OrderItem } from "@/server/types";

export const runtime = "nodejs";

const OrderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        designProductId: z.string().optional(),
      })
    )
    .min(1, "Your cart is empty."),
  shippingAddress: z.object({
    fullName: z.string().min(2, "Full name is required."),
    email: z.string().email("Please enter a valid email address."),
    phone: z.string().min(7, "Please enter a valid Sri Lankan phone number."),
    addressLine1: z.string().min(4, "Street address is required."),
    addressLine2: z.string().optional(),
    city: z.string().min(2, "City / town is required."),
    district: z.string().min(2, "District is required."),
    postalCode: z.string().optional(),
    notes: z.string().optional(),
  }),
  paymentMethod: z.enum([
    "cod",
    "payhere",
    "payments_lk",
    "mintpay",
    "koko",
    "bank_transfer",
    "card",
  ]),
  paymentReference: z.string().optional(),
  promoCode: z.string().optional(),
});

class OrderValidationError extends Error {}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const store = await readStore();
  const orders =
    user.role === "admin"
      ? [...store.orders]
      : store.orders.filter(
          (o) =>
            o.userId === user.id ||
            o.shippingAddress.email.toLowerCase() === user.email.toLowerCase()
        );

  orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();

  try {
    const body = await req.json();
    const parsed = OrderCreateSchema.parse(body);

    const createdOrder = await mutateStore((store) => {
      const enabledMethods = normalizeEnabledPaymentMethods(
        store.settings?.enabledPaymentMethods
      );
      const isCheckoutControlled = (
        ALL_CHECKOUT_PAYMENT_METHODS as readonly string[]
      ).includes(parsed.paymentMethod);
      if (
        isCheckoutControlled &&
        !(enabledMethods as readonly string[]).includes(parsed.paymentMethod)
      ) {
        throw new OrderValidationError(
          "The selected payment method is currently unavailable. Please choose another payment option."
        );
      }

      const resolvedItems: OrderItem[] = [];
      const variantMutations: Array<{
        stockRef: { stock: number };
        qty: number;
      }> = [];
      const cumulativeVariantQty = new Map<string, number>();
      const extraPillowQtyByDesign = new Map<string, number>();

      for (const reqItem of parsed.items) {
        const product = store.products.find((p) => p.id === reqItem.productId);
        if (!product) {
          throw new OrderValidationError("One of the selected products is no longer available.");
        }
        const variant = product.variants.find((v) => v.id === reqItem.variantId);
        if (!variant) {
          throw new OrderValidationError(`Selected size for ${product.name} was not found.`);
        }

        const totalForVariant =
          (cumulativeVariantQty.get(variant.id) ?? 0) + reqItem.quantity;
        if (variant.stock < totalForVariant) {
          throw new OrderValidationError(
            `Only ${variant.stock} left in stock for ${product.name} (${variant.size}).`
          );
        }
        cumulativeVariantQty.set(variant.id, totalForVariant);

        let resolvedName = product.name;
        let resolvedImage = product.images[0] || "/images/hero/hero-bedding.svg";

        if (product.slug === EXTRA_PILLOWCASE_SLUG) {
          const matchedDesign = reqItem.designProductId
            ? store.products.find((p) => p.id === reqItem.designProductId)
            : undefined;
          const designKey = matchedDesign
            ? matchedDesign.id
            : `standalone:${variant.id}`;
          const nextDesignTotal =
            (extraPillowQtyByDesign.get(designKey) ?? 0) + reqItem.quantity;

          if (nextDesignTotal > MAX_EXTRA_PILLOWCASES_PER_DESIGN) {
            throw new OrderValidationError(
              `Maximum ${MAX_EXTRA_PILLOWCASES_PER_DESIGN} extra pillow cases per design can be ordered online. Please contact us on WhatsApp to check stock availability for more.`
            );
          }
          extraPillowQtyByDesign.set(designKey, nextDesignTotal);

          const tierLabel =
            variant.id === EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID
              ? "100% Cotton"
              : "Twill Cotton";
          if (matchedDesign) {
            resolvedName = `Extra Matching Pillow Case (${tierLabel} - ${matchedDesign.name})`;
            resolvedImage = matchedDesign.images[0] || resolvedImage;
          } else {
            resolvedName = `Extra Matching Pillow Case (${tierLabel})`;
          }
        }

        const bnplNoDiscount = isBnplPayment(parsed.paymentMethod);
        const effectiveUnitPrice =
          bnplNoDiscount &&
          product.fabricTier === "twill-cotton" &&
          !product.isAccessory &&
          variant.compareAtPrice &&
          variant.compareAtPrice > variant.price
            ? variant.compareAtPrice
            : variant.price;

        variantMutations.push({ stockRef: variant, qty: reqItem.quantity });
        resolvedItems.push({
          productId: product.id,
          productSlug: product.slug,
          productName: resolvedName,
          image: resolvedImage,
          variantId: variant.id,
          size: variant.size,
          sheetStyle: variant.sheetStyle,
          sku: variant.sku,
          unitPrice: effectiveUnitPrice,
          quantity: reqItem.quantity,
          lineTotal: effectiveUnitPrice * reqItem.quantity,
        });
      }

      const subtotal = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);

      let discountAmount = 0;
      let freeShippingPromo = false;
      let appliedPromo: string | undefined;

      if (
        parsed.promoCode &&
        parsed.promoCode.trim() &&
        !isBnplPayment(parsed.paymentMethod)
      ) {
        const promoEval = evaluatePromoCode(
          store.promoCodes,
          parsed.promoCode,
          subtotal
        );
        if (!promoEval.valid) {
          throw new OrderValidationError(promoEval.message);
        }
        discountAmount = promoEval.discountAmount;
        freeShippingPromo = promoEval.freeShipping;
        appliedPromo = promoEval.code;
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shipping = calculateShippingFee(
        parsed.shippingAddress.district,
        freeShippingPromo
      );

      const total = discountedSubtotal + shipping.fee;

      for (const m of variantMutations) {
        m.stockRef.stock -= m.qty;
      }

      const now = new Date();
      const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
      const seq = 1001 + store.orders.length;
      let orderNumber = `ADR-${ymd}-${seq}`;
      while (store.orders.some((o) => o.orderNumber === orderNumber)) {
        orderNumber = `ADR-${ymd}-${seq + Math.floor(Math.random() * 900 + 100)}`;
      }

      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber,
        userId: user?.id,
        items: resolvedItems,
        shippingAddress: {
          ...parsed.shippingAddress,
          email: parsed.shippingAddress.email.trim(),
        },
        paymentMethod: parsed.paymentMethod,
        paymentReference: parsed.paymentReference?.trim() || undefined,
        promoCode: appliedPromo,
        subtotal,
        discountAmount,
        shippingFee: shipping.fee,
        total,
        status:
          parsed.paymentMethod === "card" || parsed.paymentMethod === "koko"
            ? "confirmed"
            : "pending",
        trackingNote:
          parsed.paymentMethod === "cod"
            ? "Order received. Preparing for Cash on Delivery dispatch."
            : parsed.paymentMethod === "payhere"
              ? "Order created. Awaiting PayHere online payment confirmation."
              : parsed.paymentMethod === "payments_lk"
                ? "Order created. Awaiting 3D Secure card payment confirmation."
                : parsed.paymentMethod === "bank_transfer"
                  ? "Awaiting bank transfer verification by our Kadawatha team."
                  : parsed.paymentMethod === "mintpay"
                    ? "Order created. Awaiting Mintpay payment approval."
                    : parsed.paymentMethod === "koko"
                      ? "Koko Pay 1st installment authorized. Queued for packing."
                      : "Payment authorized. Queued for packing.",
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      store.orders.unshift(order);
      return order;
    });

    // Only send order confirmation email immediately when payment is not awaiting external verification
    if (!requiresPaymentVerification(createdOrder.paymentMethod)) {
      await sendOrderPlacedEmails(createdOrder);
    }

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Please check your checkout details." },
        { status: 400 }
      );
    }
    if (err instanceof OrderValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to place order right now." },
      { status: 500 }
    );
  }
}
