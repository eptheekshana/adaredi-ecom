"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CreditCard,
  Mail,
  Megaphone,
  Package,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ALL_CHECKOUT_PAYMENT_METHODS,
  formatLKR,
  normalizeEnabledPaymentMethods,
  normalizePaymentMethodOrder,
  ORDER_STATUS_META,
} from "@/lib/commerce";
import type {
  CheckoutPaymentMethod,
  OrderStatus,
  PromoCode,
} from "@/server/types";
import { InquiriesTab } from "./InquiriesTab";
import { MarketingTab } from "./MarketingTab";
import { OrdersTab } from "./OrdersTab";
import { OverviewTab } from "./OverviewTab";
import { PaymentsTab } from "./PaymentsTab";
import { ProductsTab } from "./ProductsTab";
import type { AdminTabId, DashboardPayload, LowStockVariant } from "./types";

export function AdminDashboardClient() {
  const { user, authLoading, showToast } = useStore();
  const [tab, setTab] = useState<AdminTabId>("overview");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isBackground = false) => {
    if (isBackground) {
      setRefreshing(true);
    } else {
      setInitialLoading(true);
    }
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(
          errBody.error ||
            `Could not load dashboard data (HTTP ${res.status}).`
        );
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    } catch {
      setError("Network error while loading the admin dashboard.");
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "admin") {
      void loadDashboard(false);
    } else if (!authLoading) {
      setInitialLoading(false);
    }
  }, [user, authLoading, loadDashboard]);

  async function handleUpdateOrder(
    orderNumber: string,
    payload: {
      status?: OrderStatus;
      trackingNote?: string;
      paymentReference?: string;
    }
  ): Promise<boolean> {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      if (payload.status) {
        showToast(
          `Updated ${orderNumber} to ${ORDER_STATUS_META[payload.status].label}${
            payload.status === "cancelled" || payload.status === "failed"
              ? " (stock restored)"
              : ""
          }`
        );
      } else {
        showToast(`Saved dispatch details for ${orderNumber}`);
      }
      await loadDashboard(true);
      return true;
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    showToast(err.error || "Failed to update order.", "error");
    return false;
  }

  async function handleCreateProduct(
    payload: Record<string, unknown>
  ): Promise<boolean> {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(err.error || "Could not create product.", "error");
      return false;
    }
    showToast("New bedding design added to catalog!");
    await loadDashboard(true);
    return true;
  }

  async function handleUpdateProduct(
    slug: string,
    payload: Record<string, unknown>
  ): Promise<boolean> {
    const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(err.error || "Could not update product.", "error");
      return false;
    }
    if (payload.setAllStock === 0) {
      showToast("Product marked as Out of Stock", "info");
    } else if (typeof payload.setAllStock === "number" && payload.setAllStock > 0) {
      showToast(`Product restocked (${payload.setAllStock} per size)`);
    } else {
      showToast("Product updated successfully");
    }
    await loadDashboard(true);
    return true;
  }

  async function handleDeleteProduct(
    slug: string,
    name: string
  ): Promise<boolean> {
    const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast(`Removed ${name} from catalog`, "info");
      await loadDashboard(true);
      return true;
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    showToast(err.error || "Could not delete product.", "error");
    return false;
  }

  async function handleQuickRestock(item: LowStockVariant, addUnits: number) {
    if (!data) return;
    const product = data.products.find((p) => p.slug === item.slug);
    if (!product) return;

    const updatedVariants = product.variants.map((v) =>
      v.id === item.variantId ? { ...v, stock: v.stock + addUnits } : v
    );
    const ok = await handleUpdateProduct(product.slug, {
      variants: updatedVariants,
    });
    if (ok) {
      showToast(`Added +${addUnits} units to ${item.sku}`);
    }
  }

  async function handleToggleInquiryStatus(
    id: string,
    nextStatus: "new" | "read"
  ) {
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(
        nextStatus === "read" ? "Marked inquiry as read" : "Marked as unread",
        "info"
      );
      await loadDashboard(true);
    } else {
      showToast("Failed to update inquiry status.", "error");
    }
  }

  async function handleDeleteInquiry(id: string) {
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Inquiry deleted", "info");
      await loadDashboard(true);
    } else {
      showToast("Failed to delete inquiry.", "error");
    }
  }

  async function handleDeleteReview(id: string) {
    const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Review removed and rating updated", "info");
      await loadDashboard(true);
    } else {
      showToast("Failed to remove review.", "error");
    }
  }

  async function handleCreatePromo(payload: {
    code: string;
    description: string;
    discountType: PromoCode["discountType"];
    value: number;
    minSubtotal: number;
    active: boolean;
  }): Promise<boolean> {
    const res = await fetch("/api/admin/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(err.error || "Could not create promo code.", "error");
      return false;
    }
    showToast(`Promo code ${payload.code} created!`);
    await loadDashboard(true);
    return true;
  }

  async function handleTogglePromo(code: string, active: boolean) {
    const res = await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    if (res.ok) {
      showToast(
        active ? `Activated ${code}` : `Paused ${code}`,
        "info"
      );
      await loadDashboard(true);
    } else {
      showToast("Could not update promo code.", "error");
    }
  }

  async function handleDeletePromo(code: string) {
    const res = await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast(`Deleted promo code ${code}`, "info");
      await loadDashboard(true);
    } else {
      showToast("Could not delete promo code.", "error");
    }
  }

  async function handleRemoveSubscriber(email: string) {
    const res = await fetch(
      `/api/admin/subscribers?email=${encodeURIComponent(email)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast(`Removed ${email} from mailing list`, "info");
      await loadDashboard(true);
    } else {
      showToast("Could not remove subscriber.", "error");
    }
  }

  async function handleUpdatePaymentSettings(
    payload: {
      enabledPaymentMethods?: CheckoutPaymentMethod[];
      paymentMethodOrder?: CheckoutPaymentMethod[];
    },
    toastMessage?: string,
    toastType: "success" | "info" = "success"
  ): Promise<boolean> {
    const res = await fetch("/api/admin/settings/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(err.error || "Could not update payment settings.", "error");
      return false;
    }
    showToast(toastMessage || "Payment method settings updated", toastType);
    await loadDashboard(true);
    return true;
  }

  if (authLoading || (initialLoading && !data)) {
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
            Administrator authentication is required to manage inventory and Sri
            Lanka orders.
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

  if (error && !data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-3xl bg-white border border-rose-200 p-8 text-center space-y-4 shadow-card">
          <AlertTriangle className="w-10 h-10 text-terracotta mx-auto" />
          <h1 className="font-serif text-2xl font-semibold text-ink">
            Unable to Load Dashboard
          </h1>
          <p className="text-sm text-muted">{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard(false)}
            className="inline-flex items-center gap-2 rounded-full bg-ink text-cream px-6 py-2.5 text-xs font-semibold hover:bg-sage-dark transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const paymentMethodOrder = normalizePaymentMethodOrder(
    data.settings?.paymentMethodOrder
  );
  const enabledPaymentMethods = normalizeEnabledPaymentMethods(
    data.settings?.enabledPaymentMethods,
    paymentMethodOrder
  );
  const hiddenPaymentCount =
    ALL_CHECKOUT_PAYMENT_METHODS.length - enabledPaymentMethods.length;

  const tabs: Array<{
    id: AdminTabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: "amber" | "rose";
  }> = [
    {
      id: "overview",
      label: "Overview",
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      id: "orders",
      label: `Orders (${data.orders.length})`,
      icon: <Package className="w-3.5 h-3.5" />,
      badge: data.metrics.pendingOrders > 0 ? data.metrics.pendingOrders : undefined,
      badgeTone: "amber",
    },
    {
      id: "products",
      label: `Products (${data.products.length})`,
      icon: <Boxes className="w-3.5 h-3.5" />,
      badge: data.metrics.lowStockCount > 0 ? data.metrics.lowStockCount : undefined,
      badgeTone: "amber",
    },
    {
      id: "payments",
      label: `Payment Methods (${enabledPaymentMethods.length}/${ALL_CHECKOUT_PAYMENT_METHODS.length})`,
      icon: <CreditCard className="w-3.5 h-3.5" />,
      badge: hiddenPaymentCount > 0 ? hiddenPaymentCount : undefined,
      badgeTone: "amber",
    },
    {
      id: "inquiries",
      label: `Inbox & Reviews (${data.inquiries.length + data.reviews.length})`,
      icon: <Mail className="w-3.5 h-3.5" />,
      badge:
        data.metrics.unreadInquiries > 0
          ? data.metrics.unreadInquiries
          : undefined,
      badgeTone: "rose",
    },
    {
      id: "marketing",
      label: "Promos & Customers",
      icon: <Megaphone className="w-3.5 h-3.5" />,
    },
  ];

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
          disabled={refreshing}
          onClick={() => void loadDashboard(true)}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-sand px-5 py-2.5 text-xs font-semibold text-ink hover:border-ink transition self-start disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* Inline error banner on background refresh failure */}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-sand p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>NET REVENUE</span>
            <TrendingUp className="w-4 h-4 text-sage-dark" />
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-2">
            {formatLKR(data.metrics.totalRevenue)}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.metrics.totalOrders} orders • Avg{" "}
            {formatLKR(data.metrics.averageOrderValue)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTab("orders")}
          className="text-left rounded-3xl bg-white border border-sand p-5 shadow-sm hover:border-sage transition"
        >
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>AWAITING DISPATCH</span>
            <Package className="w-4 h-4 text-terracotta" />
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-2">
            {data.metrics.pendingOrders}
          </p>
          <p className="text-xs text-muted mt-1">
            Pending &amp; Confirmed ({data.metrics.deliveredOrders} delivered)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab("products")}
          className="text-left rounded-3xl bg-white border border-sand p-5 shadow-sm hover:border-sage transition"
        >
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>ACTIVE CATALOG</span>
            <Boxes className="w-4 h-4 text-sage-dark" />
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-2">
            {data.metrics.totalProducts}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.metrics.lowStockCount > 0 ? (
              <span className="text-amber-700 inline-flex items-center gap-1 font-medium">
                <AlertTriangle className="w-3 h-3" />
                {data.metrics.lowStockCount} low-stock sizes
              </span>
            ) : (
              "All variants well stocked"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab("inquiries")}
          className="text-left rounded-3xl bg-white border border-sand p-5 shadow-sm hover:border-sage transition"
        >
          <div className="flex items-center justify-between text-muted text-xs font-semibold">
            <span>INBOX &amp; AUDIENCE</span>
            <Mail className="w-4 h-4 text-gold" />
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-2">
            {data.metrics.unreadInquiries > 0
              ? `${data.metrics.unreadInquiries} unread`
              : data.metrics.totalInquiries}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.metrics.subscribersCount} subscribers •{" "}
            {data.metrics.totalCustomers} accounts
          </p>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sand pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition ${
              tab === t.id
                ? "bg-ink text-cream"
                : "bg-white border border-sand text-muted hover:text-ink"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.badge !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  t.badgeTone === "rose"
                    ? "bg-terracotta text-white"
                    : tab === t.id
                      ? "bg-amber-400 text-ink"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      {tab === "overview" && (
        <OverviewTab
          data={data}
          onSwitchTab={setTab}
          onQuickRestock={handleQuickRestock}
        />
      )}

      {tab === "orders" && (
        <OrdersTab orders={data.orders} onUpdateOrder={handleUpdateOrder} />
      )}

      {tab === "products" && (
        <ProductsTab
          products={data.products}
          collections={data.collections}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onNotify={showToast}
        />
      )}

      {tab === "payments" && (
        <PaymentsTab
          enabledPaymentMethods={enabledPaymentMethods}
          paymentMethodOrder={paymentMethodOrder}
          onUpdatePaymentSettings={handleUpdatePaymentSettings}
        />
      )}

      {tab === "inquiries" && (
        <InquiriesTab
          inquiries={data.inquiries}
          reviews={data.reviews}
          onToggleInquiryStatus={handleToggleInquiryStatus}
          onDeleteInquiry={handleDeleteInquiry}
          onDeleteReview={handleDeleteReview}
        />
      )}

      {tab === "marketing" && (
        <MarketingTab
          promoCodes={data.promoCodes}
          subscribers={data.subscribers}
          customers={data.customers}
          onCreatePromo={handleCreatePromo}
          onTogglePromo={handleTogglePromo}
          onDeletePromo={handleDeletePromo}
          onRemoveSubscriber={handleRemoveSubscriber}
          onCopySuccess={(msg) => showToast(msg, "info")}
        />
      )}
    </div>
  );
}
