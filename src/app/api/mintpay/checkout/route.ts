import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mutateStore, readStore } from "@/server/db";
import { createMintpayPurchase } from "@/server/mintpay";

export const runtime = "nodejs";

const CheckoutInitSchema = z.object({
  orderNumber: z.string().min(4),
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CheckoutInitSchema.parse(body);

    const store = await readStore();
    const order = store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === parsed.orderNumber.trim().toUpperCase() &&
        o.shippingAddress.email.toLowerCase() === parsed.email.trim().toLowerCase()
    );

    if (!order) {
      return NextResponse.json(
        { error: "Matching order not found." },
        { status: 404 }
      );
    }

    const appOrigin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const session = await createMintpayPurchase({
      order,
      appOrigin,
      clientIp,
    });

    if (session.mode === "hosted") {
      await mutateStore((s) => {
        const target = s.orders.find((o) => o.orderNumber === order.orderNumber);
        if (target) {
          target.paymentReference = session.purchaseId;
          target.updatedAt = new Date().toISOString();
        }
      });
    }

    return NextResponse.json(session);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid Mintpay checkout request.", issues: err.issues },
        { status: 400 }
      );
    }
    const msg =
      err instanceof Error
        ? err.message
        : "Unable to initialize Mintpay checkout session.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
