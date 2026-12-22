import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readStore } from "@/server/db";
import { evaluatePromoCode } from "@/server/promo";

export const runtime = "nodejs";

const PromoRequestSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, subtotal } = PromoRequestSchema.parse(body);
    const store = await readStore();
    const evaluation = evaluatePromoCode(store.promoCodes, code, subtotal);

    return NextResponse.json(evaluation, {
      status: evaluation.valid ? 200 : 400,
    });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        code: "",
        discountAmount: 0,
        freeShipping: false,
        message: "Invalid promo request.",
      },
      { status: 400 }
    );
  }
}
