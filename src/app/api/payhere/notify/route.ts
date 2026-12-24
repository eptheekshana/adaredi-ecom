import { NextRequest, NextResponse } from "next/server";
import { mutateStore } from "@/server/db";
import { sendPaymentConfirmedEmail } from "@/server/email";
import { syncStockForStatusTransition } from "@/server/order-stock";
import { verifyPayHereNotifySignature } from "@/server/payhere";

export const runtime = "nodejs";

/**
 * Official PayHere IPN (Instant Payment Notification) webhook endpoint.
 * Receives application/x-www-form-urlencoded callbacks from PayHere servers,
 * verifies the MD5 signature using PAYHERE_MERCHANT_SECRET from .env.local,
 * and updates the order status atomically.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const merchant_id = String(formData.get("merchant_id") || "");
    const order_id = String(formData.get("order_id") || "");
    const payment_id = String(formData.get("payment_id") || "");
    const payhere_amount = String(formData.get("payhere_amount") || "");
    const payhere_currency = String(formData.get("payhere_currency") || "");
    const status_code = String(formData.get("status_code") || "");
    const md5sig = String(formData.get("md5sig") || "");
    const method = String(formData.get("method") || "");

    if (!merchant_id || !order_id || !md5sig) {
      return NextResponse.json(
        { error: "Missing required PayHere notification parameters." },
        { status: 400 }
      );
    }

    const valid = verifyPayHereNotifySignature({
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    });

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid PayHere signature." },
        { status: 403 }
      );
    }

    const result = await mutateStore((store) => {
      const order = store.orders.find(
        (o) => o.orderNumber.toUpperCase() === order_id.trim().toUpperCase()
      );
      if (!order) return null;

      const prevStatus = order.status;
      order.paymentReference = payment_id || order.paymentReference;
      order.updatedAt = new Date().toISOString();

      let newlyConfirmed = false;

      if (status_code === "2") {
        if (
          prevStatus !== "confirmed" &&
          prevStatus !== "packed" &&
          prevStatus !== "shipped" &&
          prevStatus !== "delivered"
        ) {
          try {
            syncStockForStatusTransition(store, order, prevStatus, "confirmed");
          } catch {
            // Allow webhook confirmation even if stock fluctuated
          }
          order.status = "confirmed";
          newlyConfirmed = true;
        }
        order.trackingNote = `PayHere payment verified (${method || "Online"} • Ref ${payment_id}). Queued for Kadawatha dispatch.`;
      } else if (status_code === "0") {
        if (prevStatus === "pending") {
          order.trackingNote = `PayHere payment pending confirmation (Ref ${payment_id}).`;
        }
      } else if (status_code === "-1" || status_code === "-2" || status_code === "-3") {
        if (
          prevStatus !== "confirmed" &&
          prevStatus !== "packed" &&
          prevStatus !== "shipped" &&
          prevStatus !== "delivered"
        ) {
          syncStockForStatusTransition(store, order, prevStatus, "failed");
          order.status = "failed";
          order.trackingNote = `PayHere payment failed or cancelled (status ${status_code}).`;
        }
      }

      return { order, newlyConfirmed };
    });

    if (!result) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (result.newlyConfirmed) {
      await sendPaymentConfirmedEmail(result.order);
    }

    return NextResponse.json({
      received: true,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process PayHere notification." },
      { status: 500 }
    );
  }
}
