import { NextRequest, NextResponse } from "next/server";
import { mutateStore, readStore } from "@/server/db";
import {
  getPayHereConfig,
  retrievePayHerePaymentByOrder,
} from "@/server/payhere";

export const runtime = "nodejs";

/**
 * Verifies a PayHere order's payment status server-to-server using PayHere's
 * OAuth 2.0 Retrieval API (PAYHERE_APP_ID & PAYHERE_APP_SECRET from .env.local).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber")?.trim() || "";
  const email = searchParams.get("email")?.trim().toLowerCase() || "";

  if (!orderNumber || !email) {
    return NextResponse.json(
      { error: "orderNumber and email are required." },
      { status: 400 }
    );
  }

  const store = await readStore();
  const order = store.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber.toUpperCase() &&
      o.shippingAddress.email.toLowerCase() === email
  );

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const cfg = getPayHereConfig();
  if (!cfg.hasOAuthCredentials) {
    return NextResponse.json(
      {
        configured: false,
        orderStatus: order.status,
        message: "PayHere OAuth credentials are not configured.",
      },
      { status: 200 }
    );
  }

  try {
    const result = await retrievePayHerePaymentByOrder(order.orderNumber);

    if (result.paid && order.status === "pending") {
      await mutateStore((s) => {
        const target = s.orders.find((o) => o.orderNumber === order.orderNumber);
        if (target) {
          target.status = "confirmed";
          if (result.payment?.payment_id) {
            target.paymentReference = String(result.payment.payment_id);
          }
          target.trackingNote = `PayHere payment verified via Retrieval API (Ref ${result.payment?.payment_id ?? "PayHere"}) — Queued for Kadawatha dispatch.`;
          target.updatedAt = new Date().toISOString();
        }
      });
    }

    return NextResponse.json({
      configured: true,
      env: cfg.env,
      found: result.found,
      paid: result.paid,
      orderStatus: result.paid ? "confirmed" : order.status,
      paymentId: result.payment?.payment_id ? String(result.payment.payment_id) : undefined,
    });
  } catch {
    return NextResponse.json(
      {
        configured: true,
        env: cfg.env,
        found: false,
        paid: false,
        orderStatus: order.status,
        message: "Unable to reach PayHere Retrieval API right now.",
      },
      { status: 200 }
    );
  }
}
