import { NextRequest, NextResponse } from "next/server";
import { mutateStore } from "@/server/db";
import { sendPaymentConfirmedEmail } from "@/server/email";
import { syncStockForStatusTransition } from "@/server/order-stock";
import {
  verifyPaymentsLkWebhook,
  WEBHOOK_SIGNATURE_HEADER,
} from "@/server/payments-lk";

export const runtime = "nodejs";

/**
 * Official Payments.lk signed webhook endpoint.
 * Reads the exact raw body bytes and verifies `payments-signature` via HMAC-SHA256
 * using PAYMENTS_LK_WEBHOOK_SECRET from .env.local.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sigHeader = req.headers.get(WEBHOOK_SIGNATURE_HEADER);

  if (!sigHeader) {
    return NextResponse.json(
      { error: "Missing payments-signature header." },
      { status: 400 }
    );
  }

  let event;
  try {
    event = verifyPaymentsLkWebhook(rawBody, sigHeader);
  } catch {
    return NextResponse.json(
      { error: "Invalid Payments.lk webhook signature." },
      { status: 400 }
    );
  }

  if (event.type === "test.ping") {
    return NextResponse.json({ received: true, type: event.type });
  }

  if (event.type === "payment.succeeded") {
    const payment = event.data;
    const orderNumber = payment.reference?.trim();
    if (orderNumber) {
      const updated = await mutateStore((store) => {
        const order = store.orders.find(
          (o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase()
        );
        if (!order) return null;
        if (
          order.status === "confirmed" ||
          order.status === "packed" ||
          order.status === "shipped" ||
          order.status === "delivered"
        ) {
          return null; // idempotent
        }

        try {
          syncStockForStatusTransition(store, order, order.status, "confirmed");
        } catch {
          // Allow webhook confirmation even if stock changed
        }
        order.status = "confirmed";
        order.paymentReference = payment.id || order.paymentReference;
        order.trackingNote = `Card payment verified (Ref ${payment.id}). Queued for Kadawatha dispatch.`;
        order.updatedAt = new Date().toISOString();
        return order;
      });

      if (updated) {
        await sendPaymentConfirmedEmail(updated);
      }
    }
  } else if (event.type === "payment.failed") {
    const payment = event.data;
    const orderNumber = payment.reference?.trim();
    if (orderNumber) {
      await mutateStore((store) => {
        const order = store.orders.find(
          (o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase()
        );
        if (
          !order ||
          order.status === "confirmed" ||
          order.status === "packed" ||
          order.status === "shipped" ||
          order.status === "delivered"
        ) {
          return;
        }
        syncStockForStatusTransition(store, order, order.status, "failed");
        order.status = "failed";
        order.trackingNote = `Card payment failed${payment.failureMessage ? `: ${payment.failureMessage}` : "."}`;
        order.updatedAt = new Date().toISOString();
      });
    }
  }

  return NextResponse.json({ received: true, type: event.type });
}
