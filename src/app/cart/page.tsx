"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { KokoLogo, MintpayLogo } from "@/components/payments/PaymentLogos";
import {
  buildExtraPillowcaseWhatsAppUrl,
  calculateShippingFee,
  EXTRA_PILLOWCASE_SLUG,
  formatLKR,
  formatVariantLabel,
  getCartLineKey,
  getThreeInstallments,
  MAX_EXTRA_PILLOWCASES_PER_DESIGN,
  SRI_LANKA_DISTRICTS,
} from "@/lib/commerce";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useStore();
  const [district, setDistrict] = useState<string>("Colombo");

  const shipping = calculateShippingFee(district, false);
  const estimatedTotal = subtotal + shipping.fee;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 rounded-full bg-oat mx-auto flex items-center justify-center text-muted">
          <ShoppingBag className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-4xl font-semibold text-ink">
          Your Bedding Bag is Empty
        </h1>
        <p className="text-sm sm:text-base text-muted max-w-md mx-auto">
          Discover 100% Fully Cotton sets (from Rs. 1,900) and Twill Cotton sets
          with Rs. 100 Special Discount (from Rs. 1,300).
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-ink text-cream px-8 py-4 text-sm font-semibold hover:bg-sage-dark transition"
        >
          Browse Bedding Catalog
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-sage-dark">
            Shopping Bag
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Review Your Bedding Selection
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-muted hover:text-rose-700 underline"
        >
          Clear Bag
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => {
            const lineKey = getCartLineKey(item);
            const isExtraPillow =
              Boolean(item.isExtraPillowcase) ||
              item.productSlug === EXTRA_PILLOWCASE_SLUG;
            const atExtraLimit =
              isExtraPillow &&
              item.quantity >= MAX_EXTRA_PILLOWCASES_PER_DESIGN;
            const linkSlug = item.designProductSlug || item.productSlug;

            return (
              <div
                key={lineKey}
                className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 rounded-3xl bg-white border border-sand shadow-card"
              >
                <Link
                  href={`/products/${linkSlug}`}
                  className="w-24 h-24 rounded-2xl overflow-hidden bg-oat shrink-0 border border-sand"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${linkSlug}`}
                    className="font-serif text-xl font-semibold text-ink hover:text-sage-dark"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-muted mt-1">
                    Option:{" "}
                    <strong className="text-ink">
                      {formatVariantLabel(item.size, item.sheetStyle)}
                    </strong>{" "}
                    • SKU: {item.sku}
                  </p>
                  <p className="text-sm font-semibold text-sage-dark mt-1">
                    {formatLKR(item.unitPrice)} each
                  </p>
                  {atExtraLimit && (
                    <p className="text-xs text-muted mt-1.5 flex flex-wrap items-center gap-2">
                      <span>
                        Max {MAX_EXTRA_PILLOWCASES_PER_DESIGN} per design
                        online.
                      </span>
                      <a
                        href={buildExtraPillowcaseWhatsAppUrl(
                          item.designProductName || item.productName
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#1F8A4C] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Ask stock on WhatsApp for more
                      </a>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-sand/60">
                  <div className="inline-flex items-center rounded-full border border-sand bg-cream">
                    <button
                      type="button"
                      onClick={() => updateQuantity(lineKey, item.quantity - 1)}
                      className="p-2 text-ink hover:text-sage-dark"
                      aria-label="Decrease"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-ink">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.maxStock}
                      onClick={() => updateQuantity(lineKey, item.quantity + 1)}
                      className="p-2 text-ink hover:text-sage-dark disabled:opacity-30"
                      aria-label="Increase"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-base font-bold text-ink min-w-[95px] text-right">
                    {formatLKR(item.unitPrice * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(lineKey)}
                    className="p-2 text-muted hover:text-rose-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl bg-white border border-sand p-6 sm:p-7 shadow-card space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Order Summary
            </h2>

            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-950 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                <strong>Rs. 100 Special Discount</strong> is already applied on
                all Twill Cotton bedsheet sets, with no coupon code required.
              </span>
            </div>

            {/* District Estimator */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                Estimate Sri Lanka Delivery
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-sage"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d} District
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted">
                Estimated arrival: {shipping.eta} (Colombo Rs. 420 • Islandwide
                Rs. 500)
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-sand text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="text-ink font-medium">
                  {formatLKR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Shipping ({district})</span>
                <span className="text-ink font-medium">
                  {shipping.isFree ? "FREE" : formatLKR(shipping.fee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-ink pt-3 border-t border-sand">
                <span>Estimated Total</span>
                <span>{formatLKR(estimatedTotal)}</span>
              </div>
              <div className="pt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span>
                  or 3 ×{" "}
                  <strong className="text-zinc-900">
                    {formatLKR(getThreeInstallments(estimatedTotal)[0])}
                  </strong>{" "}
                  (0% interest) via
                </span>
                <MintpayLogo size="sm" />
                <KokoLogo size="sm" />
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full rounded-full bg-ink text-cream py-4 text-sm font-semibold hover:bg-sage-dark transition flex items-center justify-center gap-2"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
