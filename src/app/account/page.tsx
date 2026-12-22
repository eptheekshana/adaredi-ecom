"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Package, ShieldCheck, ShoppingBag } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatDate,
  formatLKR,
  formatVariantLabel,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type { Order } from "@/server/types";

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, logout } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/account");
      return;
    }
    if (user) {
      fetch("/api/orders", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { orders?: Order[] }) => {
          setOrders(data.orders || []);
        })
        .finally(() => setLoadingOrders(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-muted">
        Loading your Adaredi profile...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      {/* Profile Header */}
      <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-sage-dark">
            Member Profile
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Hello, {user.name}
          </h1>
          <p className="text-sm text-muted mt-1">
            {user.email} {user.phone ? `• ${user.phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full bg-sage text-cream px-5 py-2.5 text-xs font-semibold hover:bg-sage-dark transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Store Admin
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-sand px-5 py-2.5 text-xs font-semibold text-ink hover:bg-oat transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Order History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Your Order History
          </h2>
          <Link
            href="/shop"
            className="text-xs font-semibold text-sage-dark hover:underline"
          >
            Shop More Bedding →
          </Link>
        </div>

        {loadingOrders ? (
          <p className="text-sm text-muted py-8">Loading your orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-4">
            <Package className="w-10 h-10 text-muted mx-auto" />
            <h3 className="font-serif text-2xl text-ink">No orders placed yet</h3>
            <p className="text-sm text-muted">
              When you order Adaredi bedding, your tracking updates and receipts
              will appear here.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-ink text-cream px-6 py-3 text-sm font-semibold"
            >
              <ShoppingBag className="w-4 h-4" />
              Explore Bedding
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl bg-white border border-sand p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sand">
                  <div>
                    <span className="font-mono text-base font-bold text-ink">
                      {ord.orderNumber}
                    </span>
                    <p className="text-xs text-muted">
                      Placed {formatDate(ord.createdAt)} •{" "}
                      {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        ORDER_STATUS_META[ord.status].badgeClass
                      }`}
                    >
                      {ORDER_STATUS_META[ord.status].label}
                    </span>
                    <Link
                      href={`/track-order?orderNumber=${encodeURIComponent(
                        ord.orderNumber
                      )}&email=${encodeURIComponent(ord.shippingAddress.email)}`}
                      className="text-xs font-semibold text-sage-dark hover:underline"
                    >
                      Track →
                    </Link>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {ord.items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex justify-between text-muted"
                    >
                      <span>
                        <strong className="text-ink">{item.productName}</strong>{" "}
                        ({formatVariantLabel(item.size, item.sheetStyle)}) ×{" "}
                        {item.quantity}
                      </span>
                      <span className="text-ink font-medium">
                        {formatLKR(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-sand/70 flex justify-between items-center text-sm">
                  <span className="text-xs text-muted">
                    Delivering to {ord.shippingAddress.city},{" "}
                    {ord.shippingAddress.district}
                  </span>
                  <span className="font-bold text-ink text-base">
                    Total: {formatLKR(ord.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
