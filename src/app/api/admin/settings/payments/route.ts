import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  normalizeEnabledPaymentMethods,
  normalizePaymentMethodOrder,
} from "@/lib/commerce";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";

export const runtime = "nodejs";

const CheckoutMethodEnum = z.enum([
  "payments_lk",
  "mintpay",
  "koko",
  "payhere",
  "bank_transfer",
  "cod",
]);

const UpdatePaymentSettingsSchema = z
  .object({
    enabledPaymentMethods: z
      .array(CheckoutMethodEnum)
      .min(1, "At least one payment method must remain enabled for customers.")
      .optional(),
    paymentMethodOrder: z
      .array(CheckoutMethodEnum)
      .min(1, "Payment method order cannot be empty.")
      .optional(),
  })
  .refine(
    (data) =>
      data.enabledPaymentMethods !== undefined ||
      data.paymentMethodOrder !== undefined,
    { message: "Provide enabledPaymentMethods or paymentMethodOrder." }
  );

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const store = await readStore();
  const paymentMethodOrder = normalizePaymentMethodOrder(
    store.settings?.paymentMethodOrder
  );
  return NextResponse.json({
    paymentMethodOrder,
    enabledPaymentMethods: normalizeEnabledPaymentMethods(
      store.settings?.enabledPaymentMethods,
      paymentMethodOrder
    ),
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = UpdatePaymentSettingsSchema.parse(body);

    const updated = await mutateStore((store) => {
      const nextOrder = normalizePaymentMethodOrder(
        parsed.paymentMethodOrder ?? store.settings?.paymentMethodOrder
      );
      const nextEnabled = normalizeEnabledPaymentMethods(
        parsed.enabledPaymentMethods ?? store.settings?.enabledPaymentMethods,
        nextOrder
      );
      store.settings = {
        ...store.settings,
        paymentMethodOrder: nextOrder,
        enabledPaymentMethods: nextEnabled,
      };
      return store.settings;
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        {
          error:
            err.errors[0]?.message ||
            "Invalid payment method settings payload.",
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update payment method settings." },
      { status: 500 }
    );
  }
}
