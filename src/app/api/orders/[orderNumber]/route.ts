import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";

export const runtime = "nodejs";

const UpdateOrderSchema = z
  .object({
    status: z
      .enum([
        "pending",
        "confirmed",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
      ])
      .optional(),
    trackingNote: z.string().max(400).optional(),
    paymentReference: z.string().max(200).optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.trackingNote !== undefined ||
      data.paymentReference !== undefined,
    { message: "Provide at least one field to update." }
  );

class OrderUpdateConflictError extends Error {}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const { searchParams } = new URL(req.url);
  const emailParam = searchParams.get("email")?.trim().toLowerCase();

  const user = await getCurrentUser();
  const store = await readStore();

  const order = store.orders.find(
    (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase()
  );

  if (!order) {
    return NextResponse.json(
      { error: "No order found with that order number." },
      { status: 404 }
    );
  }

  const isAdmin = user?.role === "admin";
  const isOwner =
    Boolean(user) &&
    (order.userId === user?.id ||
      order.shippingAddress.email.toLowerCase() === user?.email.toLowerCase());
  const matchesEmail =
    Boolean(emailParam) &&
    order.shippingAddress.email.toLowerCase() === emailParam;

  if (!isAdmin && !isOwner && !matchesEmail) {
    return NextResponse.json(
      {
        error:
          "Please provide the email address used at checkout to view this order.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { orderNumber } = await context.params;

  try {
    const body = await req.json();
    const parsed = UpdateOrderSchema.parse(body);

    const updated = await mutateStore((store) => {
      const order = store.orders.find(
        (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase()
      );
      if (!order) return null;

      const prevStatus = order.status;
      const nextStatus = parsed.status ?? prevStatus;

      // Restore stock when cancelling an active order; re-deduct if re-opening a cancelled order.
      if (prevStatus !== "cancelled" && nextStatus === "cancelled") {
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          const variant = prod?.variants.find((v) => v.id === item.variantId);
          if (variant) {
            variant.stock += item.quantity;
          }
        }
      } else if (prevStatus === "cancelled" && nextStatus !== "cancelled") {
        const pendingDeductions: Array<{ variant: { stock: number }; qty: number }> = [];
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          const variant = prod?.variants.find((v) => v.id === item.variantId);
          if (variant) {
            if (variant.stock < item.quantity) {
              throw new OrderUpdateConflictError(
                `Cannot reopen order: only ${variant.stock} left in stock for ${item.productName} (${item.size}).`
              );
            }
            pendingDeductions.push({ variant, qty: item.quantity });
          }
        }
        for (const d of pendingDeductions) {
          d.variant.stock -= d.qty;
        }
      }

      order.status = nextStatus;
      if (parsed.trackingNote !== undefined) {
        order.trackingNote = parsed.trackingNote.trim() || undefined;
      }
      if (parsed.paymentReference !== undefined) {
        order.paymentReference = parsed.paymentReference.trim() || undefined;
      }
      order.updatedAt = new Date().toISOString();
      return order;
    });

    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }
    if (err instanceof OrderUpdateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Failed to update order." },
      { status: 500 }
    );
  }
}
