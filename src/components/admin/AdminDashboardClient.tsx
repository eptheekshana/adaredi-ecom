"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  Mail,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  getMinPrice,
  getTotalStock,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type {
  ContactInquiry,
  Order,
  OrderStatus,
  Product,
} from "@/server/types";

interface DashboardPayload {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    totalProducts: number;
    lowStockCount: number;
    totalInquiries: number;
    subscribersCount: number;
  };
  orders: Order[];
  products: Product[];
  inquiries: ContactInquiry[];
}

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

export function AdminDashboardClient() {
  const { user, authLoading, showToast } = useStore();
  const [tab, setTab] = useState<"orders" | "products" | "inquiries">("orders");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // New Product form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCollection, setNewCollection] = useState("botanical-nature");
  const [newFabric, setNewFabric] = useState("100% Twill Cotton");
  const [newColor, setNewColor] = useState("Ivory Sage");
  const [newDoublePrice, setNewDoublePrice] = useState(3650);
  const [newStock, setNewStock] = useState(20);
  const [creatingProduct, setCreatingProduct] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as DashboardPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "admin") {
      void loadDashboard();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadDashboard]);

  async function handleOrderStatusChange(
    orderNumber: string,
    status: OrderStatus
  ) {
    const res = await fetch(`/api/orders/${orderNumber}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Updated ${orderNumber} to ${ORDER_STATUS_META[status].label}`);
      void loadDashboard();
    } else {
      showToast("Failed to update order status.", "error");
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setCreatingProduct(true);
    try {
      const skuPrefix = newName
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 3)
        .toUpperCase() || "NEW";
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          subtitle: newSubtitle,
          description: newDesc,
          collectionSlug: newCollection,
          fabric: newFabric,
          threadCount: 300,
          weave: "Twill Weave",
          colorName: newColor,
          colorHex: "#5F7161",
          featured: true,
          bestseller: false,
          badges: ["New Arrival"],
          variants: [
            {
              size: "Double",
              sku: `ADR-${skuPrefix}-DO`,
              dimensions: 'Sheet 80" × 95" • 2 Pillowcases',
              price: Number(newDoublePrice),
              stock: Number(newStock),
            },
            {
              size: "Queen",
              sku: `ADR-${skuPrefix}-QU`,
              dimensions: 'Sheet 90" × 100" • 2 Pillowcases',
              price: Math.round((Number(newDoublePrice) * 1.18) / 50) * 50,
              stock: Number(newStock),
            },
            {
              size: "King",
              sku: `ADR-${skuPrefix}-KI`,
              dimensions: 'Sheet 102" × 106" • 2 Pillowcases',
              price: Math.round((Number(newDoublePrice) * 1.36) / 50) * 50,
              stock: Number(newStock),
            },
          ],
        }),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Could not create product.", "error");
        return;
      }

      showToast("New bedding design added to catalog!");
      setShowNewForm(false);
      setNewName("");
      setNewSubtitle("");
      setNewDesc("");
      void loadDashboard();
    } finally {
      setCreatingProduct(false);
    }
  }

  async function handleToggleBestseller(p: Product) {
    const res = await fetch(`/api/products/${p.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bestseller: !p.bestseller }),
    });
    if (res.ok) {
      showToast(
        !p.bestseller
          ? `Marked ${p.name} as Bestseller`
          : `Removed Bestseller tag from ${p.name}`
      );
      void loadDashboard();
    }
  }

  async function handleDeleteProduct(slug: string, name: string) {
    const res = await fetch(`/api/products/${slug}`, { method: "DELETE" });
    if (res.ok) {
      showToast(`Removed ${name} from catalog`, "info");
      void loadDashboard();
    } else {
      showToast("Could not delete product.", "error");
    }
  }

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-muted">
        Loading Adaredi Admin Portal...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-3xl bg-white border border-sand p-8 text-center space-y-4 shadow-card">
          <ShieldAlert className="w-12 h-12 text-terracotta mx-auto" />
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Store Admin Sign-In Required
          </h1>
          <p className="text-sm text-muted">
            Administrator authentication is required to manage inventory and
            Sri Lanka orders.
          </p>
          <Link
            href="/login?next=/admin"
            className="inline-block rounded-full bg-ink text-cream px-7 py-3.5 text-sm font-semibold hover:bg-sage-dark transition"
          >
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark">
            Adaredi Operations • Kadawatha Dispatch
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Store Management Dashboard
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-sand px-5 py-2.5 text-xs font-semibold text-ink hover:border-ink transition self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Data
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-sand p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>GROSS REVENUE</span>
            <TrendingUp className="w-4 h-4 text-sage-dark" />
          </div>
          <p className="font-serif text-3xl font-bold text-ink mt-2">
            {formatLKR(data.metrics.totalRevenue)}
          </p>
          <p className="text-xs text-muted mt-1">
            Across {data.metrics.totalOrders} total orders
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-sand p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>AWAITING DISPATCH</span>
            <Package className="w-4 h-4 text-terracotta" />
          </div>
          <p className="font-serif text-3xl font-bold text-ink mt-2">
            {data.metrics.pendingOrders}
          </p>
          <p className="text-xs text-muted mt-1">Pending &amp; Confirmed</p>
        </div>

        <div className="rounded-3xl bg-white border border-sand p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>ACTIVE CATALOG</span>
            <Boxes className="w-4 h-4 text-sage-dark" />
          </div>
          <p className="font-serif text-3xl font-bold text-ink mt-2">
            {data.metrics.totalProducts}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.metrics.lowStockCount > 0 ? (
              <span className="text-amber-700 inline-flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {data.metrics.lowStockCount} low-stock sizes
              </span>
            ) : (
              "All variants well stocked"
            )}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-sand p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>INQUIRIES &amp; LIST</span>
            <Mail className="w-4 h-4 text-gold" />
          </div>
          <p className="font-serif text-3xl font-bold text-ink mt-2">
            {data.metrics.totalInquiries}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.metrics.subscribersCount} newsletter subscribers
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-sand pb-3">
        {[
          { id: "orders" as const, label: `Orders (${data.orders.length})` },
          {
            id: "products" as const,
            label: `Products (${data.products.length})`,
          },
          {
            id: "inquiries" as const,
            label: `Customer Inquiries (${data.inquiries.length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold transition ${
              tab === t.id
                ? "bg-ink text-cream"
                : "bg-white border border-sand text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ORDERS TAB */}
      {tab === "orders" && (
        <div className="space-y-4">
          {data.orders.map((ord) => (
            <div
              key={ord.id}
              className="rounded-3xl bg-white border border-sand p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-sand">
                <div>
                  <div className="flex items-center gap-2.5">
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
                  </div>
                  <p className="text-xs text-muted mt-1">
                    {ord.shippingAddress.fullName} ({ord.shippingAddress.phone})
                    • {ord.shippingAddress.city}, {ord.shippingAddress.district}{" "}
                    • {formatDate(ord.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-ink">
                    {formatLKR(ord.total)}
                  </span>
                  <select
                    value={ord.status}
                    onChange={(e) =>
                      void handleOrderStatusChange(
                        ord.orderNumber,
                        e.target.value as OrderStatus
                      )
                    }
                    aria-label={`Status for ${ord.orderNumber}`}
                    className="rounded-xl border border-sand bg-cream px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted">
                <div>
                  <p className="font-semibold text-ink mb-1">Line Items:</p>
                  {ord.items.map((item) => (
                    <p key={item.variantId}>
                      • {item.productName} (
                      {formatVariantLabel(item.size, item.sheetStyle)}) ×{" "}
                      {item.quantity} — {formatLKR(item.lineTotal)}
                    </p>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-ink mb-1">
                    Payment &amp; Address:
                  </p>
                  <p>{PAYMENT_METHOD_LABELS[ord.paymentMethod]}</p>
                  <p>
                    {ord.shippingAddress.addressLine1},{" "}
                    {ord.shippingAddress.city} ({ord.shippingAddress.email})
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === "products" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full bg-sage text-cream px-5 py-2.5 text-xs font-semibold hover:bg-sage-dark transition"
            >
              <Plus className="w-4 h-4" />
              {showNewForm ? "Close Form" : "Add New Bedding Set"}
            </button>
          </div>

          {showNewForm && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-3xl bg-white border border-sand p-6 shadow-card grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <h3 className="sm:col-span-2 font-serif text-2xl font-semibold text-ink">
                Add New Bedding Set to Catalog
              </h3>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ceylon Fern Printed Cotton Set"
                  className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Subtitle *
                </label>
                <input
                  type="text"
                  required
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="300 TC Combed Cotton • Tropical Botanical"
                  className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Collection
                </label>
                <select
                  value={newCollection}
                  onChange={(e) => setNewCollection(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2 text-sm"
                >
                  <option value="fully-cotton">100% Fully Cotton</option>
                  <option value="twill-cotton">Twill Cotton Collection</option>
                  <option value="botanical-nature">Botanical &amp; Nature</option>
                  <option value="coastal-serene">Coastal &amp; Serene</option>
                  <option value="playful-kids">Playful &amp; Kids</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Fabric Spec *
                </label>
                <input
                  type="text"
                  required
                  value={newFabric}
                  onChange={(e) => setNewFabric(e.target.value)}
                  className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Colorway Name *
                </label>
                <input
                  type="text"
                  required
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Double Price (LKR)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={newDoublePrice}
                    onChange={(e) => setNewDoublePrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Stock per Size
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe the weave, softness, and design inspiration..."
                  className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={creatingProduct}
                  className="rounded-full bg-ink text-cream px-7 py-2.5 text-xs font-semibold hover:bg-sage-dark transition"
                >
                  {creatingProduct ? "Publishing..." : "Publish Product"}
                </button>
              </div>
            </form>
          )}

          <div className="rounded-3xl bg-white border border-sand overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-oat border-b border-sand text-xs uppercase text-muted">
                  <tr>
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Collection</th>
                    <th className="py-3.5 px-4">From Price</th>
                    <th className="py-3.5 px-4">Total Stock</th>
                    <th className="py-3.5 px-4">Bestseller</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {data.products.map((p) => (
                    <tr key={p.id} className="hover:bg-cream/60">
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/products/${p.slug}`}
                          className="font-semibold text-ink hover:text-sage-dark"
                        >
                          {p.name}
                        </Link>
                        <p className="text-xs text-muted">{p.fabric}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs capitalize text-muted">
                        {p.collectionSlug.replace(/-/g, " ")}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        {formatLKR(getMinPrice(p))}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {getTotalStock(p)} units
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleBestseller(p)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            p.bestseller
                              ? "bg-sage-light text-sage-dark"
                              : "bg-oat text-muted"
                          }`}
                        >
                          {p.bestseller ? "Yes" : "No"}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p.slug, p.name)}
                          className="p-1.5 text-muted hover:text-rose-600"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INQUIRIES TAB */}
      {tab === "inquiries" && (
        <div className="space-y-4">
          {data.inquiries.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">
              No customer inquiries yet.
            </p>
          ) : (
            data.inquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-3xl bg-white border border-sand p-6 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    {inq.subject}
                  </h3>
                  <span className="text-xs text-muted">
                    {formatDate(inq.createdAt)}
                  </span>
                </div>
                <p className="text-xs font-medium text-sage-dark">
                  From: {inq.name} • {inq.email} • {inq.phone}
                </p>
                <p className="text-sm text-muted pt-1 leading-relaxed">
                  {inq.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
