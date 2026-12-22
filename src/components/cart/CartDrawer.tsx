"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { KokoLogo, MintpayLogo } from "@/components/payments/PaymentLogos";
import {
  formatLKR,
  formatVariantLabel,
  FREE_SHIPPING_THRESHOLD,
  getThreeInstallments,
} from "@/lib/commerce";

export function CartDrawer() {
  const {
    items,
    subtotal,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
  } = useStore();

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end p-0 sm:p-3">
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-zinc-950/45 backdrop-blur-xs transition-opacity"
      />

      {/* Modern Floating Rounded Sheet */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full sm:rounded-3xl shadow-2xl flex flex-col border border-zinc-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-zinc-950 text-white flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-zinc-950">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-2 rounded-full hover:bg-zinc-100 text-zinc-500 hover:text-zinc-950 transition"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-6 py-3.5 bg-zinc-50 border-b border-zinc-100">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 mb-2">
            <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
            {remainingForFree === 0 ? (
              <span className="text-emerald-800 font-bold">
                Unlocked FREE islandwide delivery!
              </span>
            ) : (
              <span>
                Add <strong className="text-zinc-950">{formatLKR(remainingForFree)}</strong>{" "}
                more for <strong className="text-zinc-950">FREE shipping</strong>
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3.5">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-zinc-100 mx-auto flex items-center justify-center text-zinc-400">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-zinc-950">
                Your bag is empty
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 max-w-xs mx-auto">
                Explore 100% Fully Cotton (from Rs. 1,900) and Twill Cotton
                (from Rs. 1,300) bedsheet sets.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="inline-flex items-center gap-2 rounded-full bg-zinc-950 text-white px-6 py-3 text-xs font-bold hover:bg-emerald-900 transition"
              >
                <span>Explore Bedding</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3.5 p-3.5 rounded-2xl bg-zinc-50/80 border border-zinc-200/70"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeCart}
                  className="w-20 h-20 rounded-xl overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/60"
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
                    href={`/products/${item.productSlug}`}
                    onClick={closeCart}
                    className="text-sm font-bold text-zinc-950 hover:text-emerald-800 line-clamp-1"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    <span className="font-semibold text-zinc-800">
                      {formatVariantLabel(item.size, item.sheetStyle)}
                    </span>{" "}
                    • {formatLKR(item.unitPrice)}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center rounded-full border border-zinc-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity - 1)
                        }
                        className="p-1.5 text-zinc-700 hover:text-zinc-950"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-zinc-950">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity + 1)
                        }
                        className="p-1.5 text-zinc-700 hover:text-zinc-950"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-extrabold text-zinc-950">
                        {formatLKR(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="text-zinc-400 hover:text-rose-600 transition"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-zinc-200 bg-white space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  Subtotal
                </span>
                <span className="text-xl font-extrabold text-zinc-950">
                  {formatLKR(subtotal)}
                </span>
              </div>
              <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-1.5">
                <span>
                  or 3 ×{" "}
                  <strong className="text-zinc-900">
                    {formatLKR(getThreeInstallments(subtotal)[0])}
                  </strong>{" "}
                  (0% interest) with
                </span>
                <MintpayLogo size="xs" />
                <span className="text-zinc-300">/</span>
                <KokoLogo size="xs" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeCart}
                className="rounded-full border border-zinc-300 text-zinc-900 text-center py-3 text-xs font-bold hover:border-zinc-950 transition"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="rounded-full bg-zinc-950 text-white text-center py-3 text-xs font-bold hover:bg-emerald-900 transition"
              >
                Checkout →
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
