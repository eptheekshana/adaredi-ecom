import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";
import type { PromoCode } from "@/server/types";

export const runtime = "nodejs";

const CreatePromoSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Promo code must be at least 3 characters.")
      .max(40)
      .regex(
        /^[A-Za-z0-9_-]+$/,
        "Promo code can only contain letters, numbers, hyphens, and underscores."
      ),
    description: z.string().trim().min(2, "Please add a short description.").max(250),
    discountType: z.enum(["percentage", "fixed", "freeship"]),
    value: z.number().int().min(0),
    minSubtotal: z.number().int().min(0).default(0),
    active: z.boolean().default(true),
  })
  .refine(
    (data) =>
      data.discountType === "freeship" ||
      (data.discountType === "percentage" && data.value >= 1 && data.value <= 90) ||
      (data.discountType === "fixed" && data.value >= 50),
    {
      message:
        "Percentage discounts must be 1–90% and fixed discounts must be at least Rs. 50.",
    }
  );

class PromoConflictError extends Error {}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const store = await readStore();
  return NextResponse.json({ promoCodes: store.promoCodes });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = CreatePromoSchema.parse(body);
    const normalizedCode = parsed.code.toUpperCase();

    const created = await mutateStore((store) => {
      if (
        store.promoCodes.some(
          (p) => p.code.toUpperCase() === normalizedCode
        )
      ) {
        throw new PromoConflictError(`Promo code "${normalizedCode}" already exists.`);
      }

      const promo: PromoCode = {
        code: normalizedCode,
        description: parsed.description,
        discountType: parsed.discountType,
        value: parsed.discountType === "freeship" ? 0 : parsed.value,
        minSubtotal: parsed.minSubtotal,
        active: parsed.active,
      };
      store.promoCodes.unshift(promo);
      return promo;
    });

    return NextResponse.json({ promoCode: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid promo code payload." },
        { status: 400 }
      );
    }
    if (err instanceof PromoConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Failed to create promo code." },
      { status: 500 }
    );
  }
}
