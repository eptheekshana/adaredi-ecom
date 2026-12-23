import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore } from "@/server/db";

export const runtime = "nodejs";

const UpdatePromoSchema = z.object({
  description: z.string().trim().min(2).max(250).optional(),
  discountType: z.enum(["percentage", "fixed", "freeship"]).optional(),
  value: z.number().int().min(0).optional(),
  minSubtotal: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { code } = await context.params;
  const target = decodeURIComponent(code).trim().toUpperCase();

  try {
    const body = await req.json();
    const parsed = UpdatePromoSchema.parse(body);

    const updated = await mutateStore((store) => {
      const promo = store.promoCodes.find(
        (p) => p.code.toUpperCase() === target
      );
      if (!promo) return null;

      if (parsed.description !== undefined) promo.description = parsed.description;
      if (parsed.discountType !== undefined) promo.discountType = parsed.discountType;
      if (parsed.value !== undefined) promo.value = parsed.value;
      if (promo.discountType === "freeship") promo.value = 0;
      if (parsed.minSubtotal !== undefined) promo.minSubtotal = parsed.minSubtotal;
      if (parsed.active !== undefined) promo.active = parsed.active;

      return promo;
    });

    if (!updated) {
      return NextResponse.json({ error: "Promo code not found." }, { status: 404 });
    }
    return NextResponse.json({ promoCode: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid promo update." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update promo code." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { code } = await context.params;
  const target = decodeURIComponent(code).trim().toUpperCase();

  const removed = await mutateStore((store) => {
    const idx = store.promoCodes.findIndex(
      (p) => p.code.toUpperCase() === target
    );
    if (idx === -1) return false;
    store.promoCodes.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Promo code not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, code: target });
}
