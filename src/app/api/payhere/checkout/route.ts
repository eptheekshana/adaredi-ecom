import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readStore } from "@/server/db";
import {
  buildPayHereCheckoutSession,
  getPayHereConfig,
} from "@/server/payhere";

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

    const cfg = getPayHereConfig();
    const appOrigin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";

    const session = buildPayHereCheckoutSession(order, appOrigin);

    if (!session) {
      return NextResponse.json({
        mode: "pending_merchant_credentials",
        env: cfg.env,
        hasOAuthCredentials: cfg.hasOAuthCredentials,
        hasMerchantCredentials: false,
        orderNumber: order.orderNumber,
        message:
          "PayHere Merchant API (OAuth) is configured. Add PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET in .env.local to enable automatic PayHere hosted checkout redirect.",
      });
    }

    return NextResponse.json({
      mode: "hosted",
      env: session.env,
      actionUrl: session.actionUrl,
      fields: session.fields,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid PayHere checkout request.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to initialize PayHere checkout session." },
      { status: 500 }
    );
  }
}
