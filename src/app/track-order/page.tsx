"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, PackageSearch, Truck } from "lucide-react";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type { Order } from "@/server/types";

const STEPS = [
  { step: 1, label: "Order Placed" },
  { step: 2, label: "Confirmed" },
  { step: 3, label: "Packed" },
  { step: 4, label: "Out for Delivery" },
  { step: 5, label: "Delivered" },
];

function TrackOrderInner() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(
    searchParams.get("orderNumber") || ""
  );
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookupOrder(num: string, mail: string) {
    if (!num.trim()) return;
    setLoading(true);
    setError("");
    try {
      const url = `/api/orders/${encodeURIComponent(
        num.trim()
      )}?email=${encodeURIComponent(mail.trim())}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setOrder(null);
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Network error while looking up order.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const qOrder = searchParams.get("orderNumber");
    const qEmail = searchParams.get("email") || "";
    if (qOrder) {
      void lookupOrder(qOrder, qEmail);
    }
  }, [searchParams]);

  function fillSampleOrder() {
    setOrderNumber("ADR-20261122-1002");
    setEmail("tharindu@example.lk");
    void lookupOrder("ADR-20261122-1002", "tharindu@example.lk");
  }

  const currentStep = order ? ORDER_STATUS_META[order.status].step : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark">
          Islandwide Courier Tracker
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
          Track Your Adaredi Parcel
        </h1>
        <p className="text-sm text-muted">
          Enter your order number (e.g.{" "}
          <span className="font-mono text-ink">ADR-20261122-1002</span>) and
          checkout email address.
        </p>
      </div>

      {/* Search Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupOrder(orderNumber, email);
        }}
        className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Order Number *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="ADR-20261122-1002"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-sage"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Checkout Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.lk"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={fillSampleOrder}
            className="text-xs font-semibold text-sage-dark hover:underline"
          >
            Try Sample Parcel (ADR-20261122-1002)
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-ink text-cream px-7 py-3 text-sm font-semibold hover:bg-sage-dark transition inline-flex items-center gap-2"
          >
            <PackageSearch className="w-4 h-4" />
            {loading ? "Checking Status..." : "Track Parcel"}
          </button>
        </div>

        {error && (
          <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
            {error}
          </p>
        )}
      </form>

      {/* Tracking Result */}
      {order && (
        <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-sand">
            <div>
              <p className="text-xs text-muted">Order Number</p>
              <h2 className="font-mono text-xl font-bold text-ink">
                {order.orderNumber}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Placed {formatDate(order.createdAt)} • Destination:{" "}
                {order.shippingAddress.city}, {order.shippingAddress.district}
              </p>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                ORDER_STATUS_META[order.status].badgeClass
              }`}
            >
              {ORDER_STATUS_META[order.status].label}
            </span>
          </div>

          {/* 5-Stage Stepper */}
          {order.status !== "cancelled" && order.status !== "failed" && (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {STEPS.map((s) => {
                const done = currentStep >= s.step;
                return (
                  <div
                    key={s.step}
                    className={`p-3.5 rounded-2xl border text-center space-y-1.5 ${
                      done
                        ? "bg-sage-light/70 border-sage text-ink"
                        : "bg-cream border-sand text-muted"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                        done
                          ? "bg-sage text-cream"
                          : "bg-oat text-muted border border-sand"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : s.step}
                    </div>
                    <p className="text-xs font-semibold">{s.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {order.trackingNote && (
            <div className="p-4 rounded-2xl bg-oat border border-sand flex items-start gap-3 text-sm">
              <Truck className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-ink">Latest Dispatch Note</p>
                <p className="text-muted text-xs sm:text-sm mt-0.5">
                  {order.trackingNote}
                </p>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="space-y-2.5">
            {order.items.map((item, idx) => (
              <div
                key={`${item.variantId}-${idx}`}
                className="flex items-center justify-between text-sm py-2 border-b border-sand/60"
              >
                <span>
                  <strong className="text-ink">{item.productName}</strong> (
                  {formatVariantLabel(item.size, item.sheetStyle)}) ×{" "}
                  {item.quantity}
                </span>
                <span className="font-semibold text-ink">
                  {formatLKR(item.lineTotal)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 text-base font-bold text-ink">
              <span>Total ({PAYMENT_METHOD_LABELS[order.paymentMethod]})</span>
              <span>{formatLKR(order.total)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-muted">
          Loading Track Your Adaredi Parcel...
        </div>
      }
    >
      <TrackOrderInner />
    </Suspense>
  );
}
