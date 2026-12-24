"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Mail,
  MapPin,
  Phone,
  Printer,
  Save,
  Search,
  Tag,
  Truck,
} from "lucide-react";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type { Order, OrderStatus, PaymentMethod } from "@/server/types";
import { downloadCsv } from "./types";

interface OrdersTabProps {
  orders: Order[];
  onUpdateOrder: (
    orderNumber: string,
    payload: {
      status?: OrderStatus;
      trackingNote?: string;
      paymentReference?: string;
    }
  ) => Promise<boolean>;
}

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "failed",
  "cancelled",
];

const TRACKING_PRESETS = [
  "Order confirmed. Queued for Kadawatha packing.",
  "Packed & quality checked. Awaiting courier pickup.",
  "Dispatched via Colombo Express. Arriving within 1-2 working days.",
  "Dispatched via Islandwide Courier. Arriving within 2-4 working days.",
  "Delivered & signed by recipient.",
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openPackingSlip(ord: Order) {
  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) return;

  const itemsHtml = ord.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e4e7ec;">
          <strong>${escapeHtml(item.productName)}</strong><br/>
          <span style="color:#64748b;font-size:12px;">${escapeHtml(formatVariantLabel(item.size, item.sheetStyle))} • SKU: ${escapeHtml(item.sku)}</span>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e4e7ec;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e4e7ec;text-align:right;">${escapeHtml(formatLKR(item.unitPrice))}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e4e7ec;text-align:right;font-weight:600;">${escapeHtml(formatLKR(item.lineTotal))}</td>
      </tr>`
    )
    .join("");

  const addr = ord.shippingAddress;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Packing Slip - ${escapeHtml(ord.orderNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 32px; }
    .header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:16px; margin-bottom:24px; }
    .grid { display:grid; grid-template-columns:1fr 1fr; gap:24px; margin-bottom:24px; font-size:13px; }
    .box { background:#f8fafc; border:1px solid #e4e7ec; border-radius:10px; padding:14px; }
    table { width:100%; border-collapse:collapse; font-size:13px; margin-bottom:20px; }
    th { text-align:left; font-size:11px; text-transform:uppercase; color:#64748b; border-bottom:2px solid #e4e7ec; padding:8px; }
    .totals { max-width:300px; margin-left:auto; font-size:13px; }
    .totals div { display:flex; justify-content:space-between; padding:5px 0; }
    .grand { border-top:2px solid #0f172a; font-size:16px; font-weight:700; padding-top:8px !important; margin-top:4px; }
    @media print { .no-print { display:none; } body { margin:16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 style="margin:0;font-size:24px;">adaredi.com</h1>
      <p style="margin:4px 0 0;color:#64748b;font-size:12px;">Kadawatha Dispatch • Sri Lanka Bedding &amp; Home Textiles</p>
    </div>
    <div style="text-align:right;">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;">Packing Slip / Invoice</div>
      <div style="font-family:monospace;font-size:18px;font-weight:700;">${escapeHtml(ord.orderNumber)}</div>
      <div style="font-size:12px;color:#64748b;">Date: ${escapeHtml(formatDate(ord.createdAt))}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;margin-bottom:6px;">Ship To</div>
      <strong>${escapeHtml(addr.fullName)}</strong><br/>
      ${escapeHtml(addr.addressLine1)}<br/>
      ${addr.addressLine2 ? `${escapeHtml(addr.addressLine2)}<br/>` : ""}
      ${escapeHtml(addr.city)}, ${escapeHtml(addr.district)}${addr.postalCode ? ` ${escapeHtml(addr.postalCode)}` : ""}<br/>
      Phone: ${escapeHtml(addr.phone)}<br/>
      Email: ${escapeHtml(addr.email)}
      ${addr.notes ? `<p style="margin:8px 0 0;color:#475569;"><strong>Notes:</strong> ${escapeHtml(addr.notes)}</p>` : ""}
    </div>
    <div class="box">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;margin-bottom:6px;">Order &amp; Payment</div>
      Status: <strong>${escapeHtml(ORDER_STATUS_META[ord.status].label)}</strong><br/>
      Payment: <strong>${escapeHtml(PAYMENT_METHOD_LABELS[ord.paymentMethod])}</strong><br/>
      ${ord.paymentReference ? `Reference: <code>${escapeHtml(ord.paymentReference)}</code><br/>` : ""}
      ${ord.promoCode ? `Promo Code: <strong>${escapeHtml(ord.promoCode)}</strong><br/>` : ""}
      ${ord.paymentMethod === "cod" ? `<p style="margin:10px 0 0;padding:8px;background:#fef3c7;border-radius:6px;font-weight:700;">COLLECT ON DELIVERY: ${escapeHtml(formatLKR(ord.total))}</p>` : ""}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Total</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatLKR(ord.subtotal))}</span></div>
    ${ord.discountAmount > 0 ? `<div><span>Discount</span><span>-${escapeHtml(formatLKR(ord.discountAmount))}</span></div>` : ""}
    <div><span>Delivery</span><span>${ord.shippingFee === 0 ? "FREE" : escapeHtml(formatLKR(ord.shippingFee))}</span></div>
    <div class="grand"><span>Total</span><span>${escapeHtml(formatLKR(ord.total))}</span></div>
  </div>
  ${ord.trackingNote ? `<p style="margin-top:20px;font-size:12px;color:#475569;"><strong>Dispatch Note:</strong> ${escapeHtml(ord.trackingNote)}</p>` : ""}
  <div class="no-print" style="margin-top:28px;text-align:right;">
    <button onclick="window.print()" style="background:#0f172a;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-weight:600;cursor:pointer;">Print Packing Slip</button>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function OrdersTab({ orders, onUpdateOrder }: OrdersTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [paymentRefDrafts, setPaymentRefDrafts] = useState<Record<string, string>>({});
  const [savingOrder, setSavingOrder] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== "all" && ord.status !== statusFilter) return false;
      if (paymentFilter !== "all" && ord.paymentMethod !== paymentFilter) return false;
      if (!q) return true;
      return (
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.shippingAddress.fullName.toLowerCase().includes(q) ||
        ord.shippingAddress.email.toLowerCase().includes(q) ||
        ord.shippingAddress.phone.toLowerCase().includes(q) ||
        ord.shippingAddress.city.toLowerCase().includes(q) ||
        ord.shippingAddress.district.toLowerCase().includes(q) ||
        (ord.paymentReference || "").toLowerCase().includes(q) ||
        ord.items.some(
          (i) =>
            i.productName.toLowerCase().includes(q) ||
            i.sku.toLowerCase().includes(q)
        )
      );
    });
  }, [orders, search, statusFilter, paymentFilter]);

  function handleExportCsv() {
    downloadCsv(
      `adaredi-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Order Number",
        "Date",
        "Status",
        "Customer Name",
        "Phone",
        "Email",
        "Address",
        "City",
        "District",
        "Payment Method",
        "Payment Ref",
        "Items",
        "Subtotal (LKR)",
        "Discount (LKR)",
        "Shipping (LKR)",
        "Total (LKR)",
        "Tracking Note",
      ],
      filtered.map((ord) => [
        ord.orderNumber,
        ord.createdAt,
        ORDER_STATUS_META[ord.status].label,
        ord.shippingAddress.fullName,
        ord.shippingAddress.phone,
        ord.shippingAddress.email,
        [ord.shippingAddress.addressLine1, ord.shippingAddress.addressLine2]
          .filter(Boolean)
          .join(", "),
        ord.shippingAddress.city,
        ord.shippingAddress.district,
        PAYMENT_METHOD_LABELS[ord.paymentMethod],
        ord.paymentReference || "",
        ord.items
          .map(
            (i) =>
              `${i.productName} (${formatVariantLabel(i.size, i.sheetStyle)}) x${i.quantity}`
          )
          .join(" | "),
        ord.subtotal,
        ord.discountAmount,
        ord.shippingFee,
        ord.total,
        ord.trackingNote || "",
      ])
    );
  }

  async function handleStatusChange(ord: Order, nextStatus: OrderStatus) {
    setSavingOrder(ord.orderNumber);
    try {
      await onUpdateOrder(ord.orderNumber, { status: nextStatus });
    } finally {
      setSavingOrder(null);
    }
  }

  async function handleSaveNotes(ord: Order) {
    setSavingOrder(ord.orderNumber);
    try {
      const trackingNote =
        trackingDrafts[ord.id] !== undefined
          ? trackingDrafts[ord.id]
          : ord.trackingNote || "";
      const paymentReference =
        paymentRefDrafts[ord.id] !== undefined
          ? paymentRefDrafts[ord.id]
          : ord.paymentReference || "";
      await onUpdateOrder(ord.orderNumber, { trackingNote, paymentReference });
    } finally {
      setSavingOrder(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Toolbar */}
      <div className="rounded-3xl bg-white border border-sand p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone, city, SKU..."
            className="w-full rounded-full border border-sand bg-oat/50 pl-10 pr-4 py-2 text-xs text-ink focus:outline-none focus:border-sage focus:bg-white transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as OrderStatus | "all")
            }
            aria-label="Filter by order status"
            className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
          >
            <option value="all">All Statuses ({orders.length})</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_META[st].label} (
                {orders.filter((o) => o.status === st).length})
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as PaymentMethod | "all")
            }
            aria-label="Filter by payment method"
            className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
          >
            <option value="all">All Payment Methods</option>
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
              (method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              )
            )}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-oat border border-sand px-4 py-2 text-xs font-semibold text-ink hover:border-ink transition disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-2">
          <p className="font-serif text-xl font-semibold text-ink">
            No matching orders
          </p>
          <p className="text-xs text-muted">
            Try clearing your search query or status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ord) => {
            const isExpanded = expandedId === ord.id;
            const trackingValue =
              trackingDrafts[ord.id] !== undefined
                ? trackingDrafts[ord.id]
                : ord.trackingNote || "";
            const paymentRefValue =
              paymentRefDrafts[ord.id] !== undefined
                ? paymentRefDrafts[ord.id]
                : ord.paymentReference || "";
            const isBusy = savingOrder === ord.orderNumber;

            return (
              <div
                key={ord.id}
                className="rounded-3xl bg-white border border-sand p-5 sm:p-6 shadow-sm space-y-4"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-sand">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-ink">
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          ORDER_STATUS_META[ord.status].badgeClass
                        }`}
                      >
                        {ORDER_STATUS_META[ord.status].label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-oat text-muted">
                        {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                      </span>
                      {ord.promoCode && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sage-light text-sage-dark">
                          <Tag className="w-3 h-3" />
                          {ord.promoCode}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      <strong className="text-ink">
                        {ord.shippingAddress.fullName}
                      </strong>{" "}
                      • {ord.shippingAddress.phone} • {ord.shippingAddress.city},{" "}
                      {ord.shippingAddress.district} • Placed{" "}
                      {formatDate(ord.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-right mr-1">
                      <p className="text-base font-bold text-ink">
                        {formatLKR(ord.total)}
                      </p>
                      <p className="text-[11px] text-muted">
                        {ord.items.reduce((s, i) => s + i.quantity, 0)} item(s) •{" "}
                        {ord.shippingFee === 0
                          ? "Free shipping"
                          : `Ship ${formatLKR(ord.shippingFee)}`}
                      </p>
                    </div>

                    <select
                      value={ord.status}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleStatusChange(
                          ord,
                          e.target.value as OrderStatus
                        )
                      }
                      aria-label={`Status for ${ord.orderNumber}`}
                      className="rounded-xl border border-sand bg-cream px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage disabled:opacity-50"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openPackingSlip(ord)}
                      className="p-2 rounded-xl border border-sand text-muted hover:text-ink hover:border-ink transition"
                      title="Print Packing Slip"
                      aria-label={`Print packing slip for ${ord.orderNumber}`}
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : ord.id)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-sand px-3 py-2 text-xs font-semibold text-ink hover:bg-oat transition"
                    >
                      {isExpanded ? (
                        <>
                          Less <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          Dispatch <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Summary Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted">
                  <div className="space-y-1">
                    <p className="font-semibold text-ink mb-1">Line Items:</p>
                    {ord.items.map((item, idx) => (
                      <p key={`${item.variantId}-${idx}`}>
                        •{" "}
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="font-medium text-ink hover:text-sage-dark hover:underline"
                        >
                          {item.productName}
                        </Link>{" "}
                        ({formatVariantLabel(item.size, item.sheetStyle)}) ×{" "}
                        {item.quantity} -{" "}
                        <strong className="text-ink">
                          {formatLKR(item.lineTotal)}
                        </strong>
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-ink mb-1">
                      Shipping &amp; Contact:
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-sage-dark shrink-0 mt-0.5" />
                      <span>
                        {ord.shippingAddress.addressLine1}
                        {ord.shippingAddress.addressLine2
                          ? `, ${ord.shippingAddress.addressLine2}`
                          : ""}
                        , {ord.shippingAddress.city},{" "}
                        {ord.shippingAddress.district}
                        {ord.shippingAddress.postalCode
                          ? ` ${ord.shippingAddress.postalCode}`
                          : ""}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <a
                        href={`tel:${ord.shippingAddress.phone}`}
                        className="inline-flex items-center gap-1 text-sage-dark hover:underline font-medium"
                      >
                        <Phone className="w-3 h-3" />
                        {ord.shippingAddress.phone}
                      </a>
                      <a
                        href={`mailto:${ord.shippingAddress.email}`}
                        className="inline-flex items-center gap-1 text-sage-dark hover:underline font-medium"
                      >
                        <Mail className="w-3 h-3" />
                        {ord.shippingAddress.email}
                      </a>
                    </div>
                    {ord.shippingAddress.notes && (
                      <p className="text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5 mt-1.5">
                        <strong>Customer note:</strong>{" "}
                        {ord.shippingAddress.notes}
                      </p>
                    )}
                    {ord.trackingNote && !isExpanded && (
                      <p className="flex items-center gap-1.5 text-ink pt-1">
                        <Truck className="w-3.5 h-3.5 text-sage-dark shrink-0" />
                        <span>{ord.trackingNote}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Expanded Dispatch & Payment Details */}
                {isExpanded && (
                  <div className="rounded-2xl bg-oat/60 border border-sand p-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div className="rounded-xl bg-white border border-sand p-3 space-y-1">
                        <p className="font-semibold text-ink">Totals Breakdown</p>
                        <div className="flex justify-between text-muted">
                          <span>Subtotal</span>
                          <span>{formatLKR(ord.subtotal)}</span>
                        </div>
                        {ord.discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-700">
                            <span>Promo Discount</span>
                            <span>-{formatLKR(ord.discountAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-muted">
                          <span>Shipping</span>
                          <span>
                            {ord.shippingFee === 0
                              ? "FREE"
                              : formatLKR(ord.shippingFee)}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-ink border-t border-sand pt-1">
                          <span>Total</span>
                          <span>{formatLKR(ord.total)}</span>
                        </div>
                      </div>

                      <div className="md:col-span-2 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-muted mb-1">
                              Payment / Bank Reference
                            </label>
                            <input
                              type="text"
                              value={paymentRefValue}
                              onChange={(e) =>
                                setPaymentRefDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. PayHere / Bank slip ref"
                              className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-ink focus:outline-none focus:border-sage"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-muted mb-1">
                              Quick Tracking Presets
                            </label>
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) {
                                  setTrackingDrafts((prev) => ({
                                    ...prev,
                                    [ord.id]: e.target.value,
                                  }));
                                }
                              }}
                              className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-ink focus:outline-none focus:border-sage"
                            >
                              <option value="">Insert dispatch template...</option>
                              {TRACKING_PRESETS.map((preset) => (
                                <option key={preset} value={preset}>
                                  {preset}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-muted mb-1">
                            Customer-Visible Tracking &amp; Dispatch Note
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={trackingValue}
                              onChange={(e) =>
                                setTrackingDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              placeholder="Courier name, tracking number, or delivery ETA..."
                              className="flex-1 rounded-xl border border-sand bg-white px-3 py-2 text-xs text-ink focus:outline-none focus:border-sage"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSaveNotes(ord)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink text-cream px-4 py-2 text-xs font-semibold hover:bg-sage-dark transition disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Save className="w-3.5 h-3.5" />
                              )}
                              {isBusy ? "Saving..." : "Save Dispatch"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-muted">
                      Last updated: {formatDate(ord.updatedAt)} • Cancelling an
                      order automatically restores variant stock to inventory.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
