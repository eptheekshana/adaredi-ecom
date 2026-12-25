import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeEnabledPaymentMethods } from "@/lib/commerce";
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

const UpdatePaymentSettingsSchema = z.object({
  enabledPaymentMethods: z
    .array(CheckoutMethodEnum)
    .min(1, "At least one payment method must remain enabled for customers."),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const store = await readStore();
  return NextResponse.json({
    enabledPaymentMethods: normalizeEnabledPaymentMethods(
      store.settings?.enabledPaymentMethods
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

    const updatedMethods = await mutateStore((store) => {
      const normalized = normalizeEnabledPaymentMethods(
        parsed.enabledPaymentMethods
      );
      store.settings = {
        ...store.settings,
        enabledPaymentMethods: normalized,
      };
      return normalized;
    });

    return NextResponse.json({ enabledPaymentMethods: updatedMethods });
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
