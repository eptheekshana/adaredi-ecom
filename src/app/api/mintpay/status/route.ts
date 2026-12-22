import { NextRequest, NextResponse } from "next/server";
import { mutateStore, readStore } from "@/server/db";
import { checkMintpayPurchaseStatus, getMintpayConfig } from "@/server/mintpay";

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
    if (result.approved && order.status === "pending") {
      await mutateStore((s) => {
        const target = s.orders.find((o) => o.orderNumber === order.orderNumber);
        if (target) {
          target.status = "confirmed";
          target.trackingNote = `Mintpay payment approved (Ref ${order.paymentReference}) — Queued for Kadawatha dispatch.`;
          target.updatedAt = new Date().toISOString();
        }
      });
    }

    return NextResponse.json({
      configured: true,
      env: cfg.env,
      approved: result.approved,
      rawStatus: result.rawStatus,
      orderStatus: result.approved ? "confirmed" : order.status,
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
