import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  PackageSearch,
  RotateCcw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { mutateStore, readStore } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { sendPaymentConfirmedEmail } from "@/server/email";
import { checkMintpayPurchaseStatus, getMintpayConfig } from "@/server/mintpay";
import { syncStockForStatusTransition } from "@/server/order-stock";
import {
  getPayHereConfig,
  retrievePayHerePaymentByOrder,
} from "@/server/payhere";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  requiresPaymentVerification,
} from "@/lib/commerce";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{
    email?: string;
    payhere?: string;
    payments_lk?: string;
    mintpay?: string;
  }>;
}) {
  const { orderNumber } = await params;
  const { email, payhere, payments_lk, mintpay } = await searchParams;

  const store = await readStore();
  const user = await getCurrentUser();

  let order = store.orders.find(
    (o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase()
  );

  const authorized =
    order &&
    (user?.role === "admin" ||
      (user && order.userId === user.id) ||
      (user &&
        order.shippingAddress.email.toLowerCase() ===
          user.email.toLowerCase()) ||
      (email &&
        order.shippingAddress.email.toLowerCase() ===
          email.trim().toLowerCase()));

  if (!order || !authorized) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-ink">
          Look Up Your Adaredi Order
        </h1>
        <p className="text-sm text-muted">
          Enter your order number and checkout email on our tracking page to
          view full receipt details.
        </p>
        <Link
          href={`/track-order?orderNumber=${encodeURIComponent(orderNumber)}`}
          className="inline-block rounded-full bg-ink text-cream px-6 py-3 text-sm font-semibold"
        >
          Go to Order Tracker
        </Link>
      </div>
    );
  }

  // Handle payment gateway return statuses when order is still pending
  const isMintpayReturn = Boolean(mintpay);
  if (order.status === "pending" && isMintpayReturn) {
    const cfg = getMintpayConfig();
    let verifiedApproved = false;
    if (cfg.ready && order.paymentReference) {
      try {
        const res = await checkMintpayPurchaseStatus(order.paymentReference);
        const amountValid =
          res.amount === null || Math.abs(res.amount - order.total) <= 0.05;
        if (res.approved && amountValid) {
          const confirmed = await mutateStore((s) => {
            const target = s.orders.find((o) => o.id === order!.id);
            if (!target || target.status !== "pending") return null;
            target.status = "confirmed";
            target.trackingNote = `Mintpay payment approved (Ref ${target.paymentReference}). Queued for Kadawatha dispatch.`;
            target.updatedAt = new Date().toISOString();
            return target;
          });
          if (confirmed) {
            order = confirmed;
            verifiedApproved = true;
            await sendPaymentConfirmedEmail(confirmed);
          }
        }
      } catch {
        // Leave pending if Mintpay status lookup fails transiently on success return
      }
    }

    if (!verifiedApproved && (mintpay === "failed" || mintpay === "cancelled")) {
      const failedOrder = await mutateStore((s) => {
        const target = s.orders.find((o) => o.id === order!.id);
        if (!target || target.status !== "pending") return null;
        syncStockForStatusTransition(s, target, target.status, "failed");
        target.status = "failed";
        target.trackingNote = "Mintpay payment was not completed. Order failed.";
        target.updatedAt = new Date().toISOString();
        return target;
      });
      if (failedOrder) {
        order = failedOrder;
      }
    }
  }

  const returnedOtherGatewayFailed =
    payhere === "cancelled" ||
    payhere === "failed" ||
    payments_lk === "cancelled" ||
    payments_lk === "failed";

  if (order.status === "pending" && returnedOtherGatewayFailed) {
    const failedOrder = await mutateStore((s) => {
      const target = s.orders.find((o) => o.id === order!.id);
      if (!target || target.status !== "pending") return null;
      syncStockForStatusTransition(s, target, target.status, "failed");
      target.status = "failed";
      target.trackingNote = "Payment was not completed at the gateway. Order failed.";
      target.updatedAt = new Date().toISOString();
      return target;
    });
    if (failedOrder) {
      order = failedOrder;
    }
  } else if (order.status === "pending" && payhere === "returned") {
    const cfg = getPayHereConfig();
    if (cfg.hasOAuthCredentials) {
      try {
        const res = await retrievePayHerePaymentByOrder(order.orderNumber);
        if (res.paid) {
          const confirmed = await mutateStore((s) => {
            const target = s.orders.find((o) => o.id === order!.id);
            if (!target || target.status !== "pending") return null;
            target.status = "confirmed";
            if (res.payment?.payment_id) {
              target.paymentReference = String(res.payment.payment_id);
            }
            target.trackingNote = `PayHere payment verified (Ref ${res.payment?.payment_id ?? "PayHere"}). Queued for Kadawatha dispatch.`;
            target.updatedAt = new Date().toISOString();
            return target;
          });
          if (confirmed) {
            order = confirmed;
            await sendPaymentConfirmedEmail(confirmed);
          }
        }
      } catch {
        // Leave pending if PayHere Retrieval API fails transiently
      }
    }
  }

  const statusMeta = ORDER_STATUS_META[order.status];
  const isFailed = order.status === "failed" || order.status === "cancelled";
  const isAwaitingPayment =
    order.status === "pending" &&
    requiresPaymentVerification(order.paymentMethod);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
      <div className="rounded-[2rem] bg-white border border-sand p-6 sm:p-10 shadow-card space-y-8">
        <div className="text-center space-y-3 pb-6 border-b border-sand">
          {isFailed ? (
            <>
              <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 mx-auto flex items-center justify-center">
                <XCircle className="w-9 h-9" />
              </div>
              <span className="text-xs uppercase tracking-[0.22em] font-semibold text-red-700 block">
                Payment Not Completed
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                Order Failed
              </h1>
              <p className="text-sm text-muted max-w-md mx-auto">
                Your payment did not complete, so this order was marked as
                failed and no confirmation email was sent.
              </p>
            </>
          ) : isAwaitingPayment ? (
            <>
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
                <Clock className="w-9 h-9" />
              </div>
              <span className="text-xs uppercase tracking-[0.22em] font-semibold text-amber-800 block">
                Payment Verification Pending
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                Awaiting Payment Completion
              </h1>
              <p className="text-sm text-muted max-w-md mx-auto">
                We have reserved your order. Your order confirmation email will
                be sent as soon as your payment is completed and verified.
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-sage-light text-sage-dark mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark block">
                Thank You For Choosing Adaredi
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                Order Confirmed!
              </h1>
            </>
          )}

          <p className="text-sm text-muted">
            Order Number:{" "}
            <strong className="text-ink font-mono text-base">
              {order.orderNumber}
            </strong>{" "}
            • Placed on {formatDate(order.createdAt)}
          </p>
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          {order.trackingNote && (
            <p className="text-xs text-muted pt-1">{order.trackingNote}</p>
          )}
        </div>

        {/* Items */}
        <div className="space-y-3">
          <h2 className="text-xs uppercase tracking-wider font-semibold text-muted">
            Items Ordered
          </h2>
          {order.items.map((item, idx) => (
            <div
              key={`${item.variantId}-${idx}`}
              className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-cream border border-sand/80"
            >
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.productName}
                  className="w-14 h-14 rounded-xl object-cover bg-oat"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {item.productName}
                  </p>
                  <p className="text-xs text-muted">
                    {formatVariantLabel(item.size, item.sheetStyle)} • Qty:{" "}
                    {item.quantity}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-ink">
                {formatLKR(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        {/* Address & Payment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-sand text-sm">
          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-muted mb-2">
              Delivery Address
            </h3>
            <p className="font-semibold text-ink">
              {order.shippingAddress.fullName}
            </p>
            <p className="text-muted">{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && (
              <p className="text-muted">{order.shippingAddress.addressLine2}</p>
            )}
            <p className="text-muted">
              {order.shippingAddress.city}, {order.shippingAddress.district}{" "}
              District
            </p>
            <p className="text-muted mt-1">{order.shippingAddress.phone}</p>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-muted mb-2">
              Payment Summary
            </h3>
            <p className="font-semibold text-ink">
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </p>
            <div className="space-y-1 mt-2 text-xs text-muted">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatLKR(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-sage-dark font-medium">
                  <span>Discount ({order.promoCode})</span>
                  <span>- {formatLKR(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>
                  {order.shippingFee === 0
                    ? "FREE"
                    : formatLKR(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-ink pt-1.5 border-t border-sand">
                <span>Total</span>
                <span>{formatLKR(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-sand">
          {isFailed ? (
            <Link
              href="/shop"
              className="flex-1 rounded-full bg-ink text-cream py-3.5 px-6 text-sm font-semibold text-center hover:bg-sage-dark transition inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Try Placing Order Again
            </Link>
          ) : (
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(
                order.orderNumber
              )}&email=${encodeURIComponent(order.shippingAddress.email)}`}
              className="flex-1 rounded-full bg-ink text-cream py-3.5 px-6 text-sm font-semibold text-center hover:bg-sage-dark transition inline-flex items-center justify-center gap-2"
            >
              <PackageSearch className="w-4 h-4" />
              Track Delivery Progress
            </Link>
          )}
          <Link
            href="/shop"
            className="flex-1 rounded-full border border-ink text-ink py-3.5 px-6 text-sm font-semibold text-center hover:bg-oat transition inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
