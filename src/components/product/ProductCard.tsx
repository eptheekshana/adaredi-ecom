"use client";

import React from "react";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatLKR,
  formatVariantLabel,
  getMaxComparePrice,
  getMinPrice,
  getThreeInstallments,
  getTotalStock,
} from "@/lib/commerce";
import { KokoLogo, MintpayLogo } from "@/components/payments/PaymentLogos";
import type { Product } from "@/server/types";

function shortSizeTag(size: string): string {
  switch (size) {
    case "Single":
      return "S";
    case "Double":
      return "D";
    case "Queen":
      return "Q";
    case "King":
      return "K";
    case "Super King":
      return "SK";
    default:
      return "EA";
  }
}

export function ProductCard({ product }: { product: Product }) {
  const { addItem, toggleWishlist, isWishlisted } = useStore();
  const saved = isWishlisted(product.id);

  const minPrice = getMinPrice(product);
  const compareAt = getMaxComparePrice(product);
  const isOutOfStock = getTotalStock(product) <= 0;
  const defaultVariant =
    product.variants.find(
      (v) =>
        v.size === "Double" && v.sheetStyle === "Flat Set" && v.stock > 0
    ) ||
    product.variants.find((v) => v.stock > 0) ||
    product.variants[0];

  const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const isRealPhoto = product.images[0]?.includes("/images/real/");

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (!defaultVariant || defaultVariant.stock <= 0) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      image: product.images[0],
      variantId: defaultVariant.id,
      size: defaultVariant.size,
      sheetStyle: defaultVariant.sheetStyle,
      sku: defaultVariant.sku,
      unitPrice: defaultVariant.price,
      regularUnitPrice: defaultVariant.compareAtPrice,
      maxStock: defaultVariant.stock,
    });
  }

  return (
    <div className="group rounded-[26px] bg-white border border-zinc-200/80 hover:border-zinc-300 overflow-hidden transition-all duration-300 hover:shadow-[0_20px_50px_-15px_rgba(15,23,42,0.1)] flex flex-col">
      {/* Studio Image Container */}
      <div className="relative aspect-[10/10] bg-zinc-100 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images[0]}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
              isRealPhoto ? "object-top scale-[1.08] group-hover:scale-[1.13]" : ""
            } ${isOutOfStock ? "opacity-70 grayscale-[25%]" : ""}`}
          />
        </Link>

        {/* Sleek Modern Pill Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
              product.fabricTier === "fully-cotton"
                ? "bg-zinc-950/85 text-white"
                : product.isAccessory
                  ? "bg-zinc-800/85 text-white"
                  : "bg-[#143628]/90 text-amber-200"
            }`}
          >
            {product.fabricTier === "fully-cotton"
              ? "100% Cotton"
              : product.isAccessory
                ? "From Rs. 220 Add-On"
                : "Twill • Rs. 100 Off"}
          </span>
          {isOutOfStock && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shadow-sm">
              Out of Stock
            </span>
          )}
          {!isOutOfStock && product.bestseller && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/90 backdrop-blur-md text-zinc-900 border border-zinc-200/60">
              Bestseller
            </span>
          )}
        </div>

        {/* Modern Glass Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
            saved
              ? "bg-rose-500 text-white shadow-sm"
              : "bg-white/85 text-zinc-800 hover:bg-white border border-zinc-200/50"
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
        </button>

        {/* Floating Quick-Add Glass Pill or Out of Stock Banner */}
        {isOutOfStock ? (
          <div className="absolute inset-x-3 bottom-3 pointer-events-none">
            <div className="w-full rounded-2xl bg-zinc-950/80 text-white py-2 px-4 text-xs font-semibold text-center backdrop-blur-md">
              Currently Out of Stock
            </div>
          </div>
        ) : (
          defaultVariant &&
          defaultVariant.stock > 0 && (
            <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
              <button
                type="button"
                onClick={handleQuickAdd}
                className="w-full rounded-2xl bg-zinc-950/90 hover:bg-emerald-900 text-white py-2.5 px-4 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg backdrop-blur-md transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Quick Add ({formatVariantLabel(defaultVariant.size, defaultVariant.sheetStyle)})
              </button>
            </div>
          )
        )}
      </div>

      {/* Modern Minimal Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-500 font-medium truncate">
              {product.colorName}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-zinc-800 shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block text-[15px] sm:text-base font-bold tracking-tight text-zinc-950 group-hover:text-emerald-800 transition leading-snug line-clamp-2"
          >
            {product.name}
          </Link>

          {!product.isAccessory && (
            <p className="text-[11px] text-zinc-500">
              1 Sheet + 2 Pillow Cases • Flat &amp; Fitted
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-zinc-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] text-zinc-400 font-medium">From</span>
              <span className="text-base font-extrabold text-zinc-950 tracking-tight">
                {formatLKR(minPrice)}
              </span>
              {compareAt && compareAt > minPrice && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatLKR(compareAt)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {uniqueSizes.map((sz) => (
                <span
                  key={sz}
                  title={sz}
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600"
                >
                  {shortSizeTag(sz)}
                </span>
              ))}
            </div>
          </div>

          {!product.isAccessory && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
              <span>
                3 ×{" "}
                <strong className="font-bold text-zinc-800">
                  {formatLKR(
                    getThreeInstallments(
                      compareAt && compareAt > minPrice ? compareAt : minPrice
                    )[0]
                  )}
                </strong>{" "}
                with
              </span>
              <MintpayLogo size="xs" />
              <span className="text-zinc-300">•</span>
              <KokoLogo size="xs" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
