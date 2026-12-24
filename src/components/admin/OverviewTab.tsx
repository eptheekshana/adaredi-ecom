"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type { OrderStatus } from "@/server/types";
import type { AdminTabId, DashboardPayload, LowStockVariant } from "./types";

interface OverviewTabProps {
  data: DashboardPayload;
  onSwitchTab: (tab: AdminTabId) => void;
  onQuickRestock: (item: LowStockVariant, addUnits: number) => Promise<void>;
}

const PIPELINE_STATUSES: Array<{
  status: OrderStatus;
  barClass: string;
}> = [
  { status: "pending", barClass: "bg-amber-400" },
  { status: "confirmed", barClass: "bg-blue-500" },
  { status: "packed", barClass: "bg-indigo-500" },
  { status: "shipped", barClass: "bg-purple-500" },
  { status: "delivered", barClass: "bg-emerald-500" },
  { status: "failed", barClass: "bg-red-500" },
  { status: "cancelled", barClass: "bg-rose-400" },
];

export function OverviewTab({
  data,
  onSwitchTab,
  onQuickRestock,
}: OverviewTabProps) {
  const [restockingKey, setRestockingKey] = useState<string | null>(null);

  const totalOrders = Math.max(1, data.metrics.totalOrders);
  const maxPaymentRev = Math.max(
    1,
    ...data.analytics.revenueByPaymentMethod.map((p) => p.revenue)
  );

  async function handleRestock(item: LowStockVariant, addUnits: number) {
    setRestockingKey(item.variantId);
    try {
      await onQuickRestock(item, addUnits);
    } finally {
      setRestockingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Order Pipeline + Payment Method Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status Pipeline */}
        <div className="rounded-3xl bg-white border border-sand p-6 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Order Fulfillment Pipeline
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Avg. Order Value: {formatLKR(data.metrics.averageOrderValue)} •{" "}
                {data.metrics.deliveredOrders} delivered
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab("orders")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline"
            >
              Manage Orders
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Stacked progress bar */}
          <div className="h-3 w-full rounded-full bg-oat overflow-hidden flex">
            {PIPELINE_STATUSES.map(({ status, barClass }) => {
              const count = data.analytics.ordersByStatus[status] || 0;
              if (count === 0) return null;
              const pct = (count / totalOrders) * 100;
              return (
                <div
                  key={status}
                  style={{ width: `${pct}%` }}
                  className={`${barClass} h-full transition-all`}
                  title={`${ORDER_STATUS_META[status].label}: ${count}`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PIPELINE_STATUSES.map(({ status, barClass }) => {
              const count = data.analytics.ordersByStatus[status] || 0;
              return (
                <div
                  key={status}
                  className="rounded-2xl bg-oat/70 border border-sand/60 px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${barClass}`} />
                    <span className="text-xs font-medium text-ink truncate">
                      {ORDER_STATUS_META[status].label}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-ink ml-2">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Revenue by Payment Method */}
        <div className="rounded-3xl bg-white border border-sand p-6 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Revenue by Payment Method
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Excludes cancelled orders
              </p>
            </div>
            <CreditCard className="w-5 h-5 text-sage-dark" />
          </div>

          {data.analytics.revenueByPaymentMethod.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">
              No active order revenue recorded yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {data.analytics.revenueByPaymentMethod.map((entry) => {
                const widthPct = Math.max(
                  6,
                  Math.round((entry.revenue / maxPaymentRev) * 100)
                );
                return (
                  <div key={entry.method} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        {PAYMENT_METHOD_LABELS[entry.method] || entry.method}
                      </span>
                      <span className="text-muted">
                        <strong className="text-ink">
                          {formatLKR(entry.revenue)}
                        </strong>{" "}
                        ({entry.orders}{" "}
                        {entry.orders === 1 ? "order" : "orders"})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-oat overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sage transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Low-Stock Alerts + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Actionable Panel */}
        <div className="rounded-3xl bg-white border border-sand p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Low-Stock Alerts ({data.lowStockVariants.length})
                </h2>
                <p className="text-xs text-muted">
                  Variants with 5 or fewer units remaining
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab("products")}
              className="text-xs font-semibold text-sage-dark hover:underline"
            >
              All Inventory
            </button>
          </div>

          {data.lowStockVariants.length === 0 ? (
            <div className="rounded-2xl bg-sage-light/70 border border-emerald-200 p-5 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-sage-dark shrink-0" />
              <p className="text-xs font-medium text-sage-dark">
                All bedding sizes and pillow cases have healthy stock levels
                (&gt; 5 units).
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sand/70 max-h-80 overflow-y-auto pr-1">
              {data.lowStockVariants.map((item) => (
                <div
                  key={item.variantId}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-sm font-semibold text-ink hover:text-sage-dark truncate block"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-muted">
                      {formatVariantLabel(item.size, item.sheetStyle)} •{" "}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        item.stock === 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                    </span>
                    <button
                      type="button"
                      disabled={restockingKey === item.variantId}
                      onClick={() => void handleRestock(item, 15)}
                      className="inline-flex items-center gap-1 rounded-full bg-ink text-cream px-3 py-1 text-xs font-semibold hover:bg-sage-dark transition disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                      {restockingKey === item.variantId ? "Saving..." : "+15"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Selling Products */}
        <div className="rounded-3xl bg-white border border-sand p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sage-dark" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Top Performing Products
                </h2>
                <p className="text-xs text-muted">
                  By net revenue from active orders
                </p>
              </div>
            </div>
            <ShoppingBag className="w-4 h-4 text-muted" />
          </div>

          {data.analytics.topProducts.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">
              Product performance will appear once orders are placed.
            </p>
          ) : (
            <div className="divide-y divide-sand/70">
              {data.analytics.topProducts.map((p, idx) => (
                <div
                  key={p.productId}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-oat text-xs font-bold text-ink flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/products/${p.productSlug}`}
                        className="text-sm font-semibold text-ink hover:text-sage-dark truncate block"
                      >
                        {p.productName}
                      </Link>
                      <p className="text-xs text-muted">
                        {p.unitsSold} {p.unitsSold === 1 ? "unit" : "units"} sold
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-ink shrink-0">
                    {formatLKR(p.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Recent Orders Snapshot */}
      <div className="rounded-3xl bg-white border border-sand p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-sage-dark" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Recent Orders
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab("orders")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline"
          >
            View All ({data.orders.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {data.orders.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">
            No orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand text-xs uppercase text-muted">
                <tr>
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {data.orders.slice(0, 5).map((ord) => (
                  <tr key={ord.id} className="hover:bg-oat/40">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-ink">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-ink text-xs">
                        {ord.shippingAddress.fullName}
                      </p>
                      <p className="text-[11px] text-muted">
                        {ord.shippingAddress.city}, {ord.shippingAddress.district}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted">
                      {formatDate(ord.createdAt)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted">
                      {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          ORDER_STATUS_META[ord.status].badgeClass
                        }`}
                      >
                        {ORDER_STATUS_META[ord.status].label}
                      </span>
                    </td>
                    <td className="py-3 text-right text-xs font-bold text-ink">
                      {formatLKR(ord.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
