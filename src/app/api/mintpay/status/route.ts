import { NextRequest, NextResponse } from "next/server";
import { mutateStore, readStore } from "@/server/db";
import { sendPaymentConfirmedEmail } from "@/server/email";
import { checkMintpayPurchaseStatus, getMintpayConfig } from "@/server/mintpay";
import { syncStockForStatusTransition } from "@/server/order-stock";

export const runtime = "nodejs";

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

  const cfg = getMintpayConfig();
  if (!cfg.hasApiKey || !order.paymentReference) {
    return NextResponse.json({
      configured: cfg.hasApiKey,
      approved: order.status === "confirmed",
      orderStatus: order.status,
    });
  }

  try {
    const result = await checkMintpayPurchaseStatus(order.paymentReference);
    const normalizedRaw = result.rawStatus.trim().toLowerCase();
    const isFailed =
      !result.approved &&
      ["failed", "rejected", "cancelled", "canceled", "declined", "expired"].includes(
        normalizedRaw
      );

    let latestStatus = order.status;

    if (result.approved && (order.status === "pending" || order.status === "failed")) {
      const confirmedOrder = await mutateStore((s) => {
        const target = s.orders.find((o) => o.orderNumber === order.orderNumber);
        if (!target || (target.status !== "pending" && target.status !== "failed")) {
          return null;
        }
        try {
          syncStockForStatusTransition(s, target, target.status, "confirmed");
        } catch {
          // Allow confirmation even if stock changed
        }
        target.status = "confirmed";
        target.trackingNote = `Mintpay payment approved (Ref ${order.paymentReference}). Queued for Kadawatha dispatch.`;
        target.updatedAt = new Date().toISOString();
        return target;
      });
      if (confirmedOrder) {
        latestStatus = confirmedOrder.status;
        await sendPaymentConfirmedEmail(confirmedOrder);
      }
    } else if (isFailed && order.status === "pending") {
      const failedOrder = await mutateStore((s) => {
        const target = s.orders.find((o) => o.orderNumber === order.orderNumber);
        if (!target || target.status !== "pending") return null;
        syncStockForStatusTransition(s, target, target.status, "failed");
        target.status = "failed";
        target.trackingNote = `Mintpay payment failed (${result.rawStatus}).`;
        target.updatedAt = new Date().toISOString();
        return target;
      });
      if (failedOrder) {
        latestStatus = failedOrder.status;
      }
    }

    return NextResponse.json({
      configured: true,
      env: cfg.env,
      approved: result.approved,
      rawStatus: result.rawStatus,
      orderStatus: latestStatus,
    });
  } catch {
    return NextResponse.json({
      configured: true,
      env: cfg.env,
      approved: false,
      orderStatus: order.status,
      message: "Unable to verify Mintpay status right now.",
    });
  }
}
