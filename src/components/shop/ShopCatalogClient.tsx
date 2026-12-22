"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { getMinPrice, getTotalStock } from "@/lib/commerce";
import type { BedSize, Collection, Product, SheetStyle } from "@/server/types";

interface ShopCatalogClientProps {
  initialProducts: Product[];
  collections: Collection[];
  initialCollection?: string;
  initialQuery?: string;
  initialSort?: string;
  initialBestseller?: boolean;
}

const SIZES: BedSize[] = ["Single", "Double", "Queen", "King", "Super King"];
const STYLES: Array<"all" | Exclude<SheetStyle, "Each">> = [
  "all",
  "Flat Set",
  "Fitted Set",
];

export function ShopCatalogClient({
  initialProducts,
  collections,
  initialCollection = "all",
  initialQuery = "",
  initialSort = "featured",
  initialBestseller = false,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const [collection, setCollection] = useState(initialCollection);
  const [selectedSize, setSelectedSize] = useState<BedSize | "all">("all");
  const [selectedStyle, setSelectedStyle] = useState<
    "all" | Exclude<SheetStyle, "Each">
  >("all");
  const [maxPrice, setMaxPrice] = useState<number>(3500);
  const [onlyBestsellers, setOnlyBestsellers] = useState(initialBestseller);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = [...initialProducts];

    if (collection !== "all") {
      list = list.filter(
        (p) => p.collectionSlug === collection || p.fabricTier === collection
      );
    }
    if (selectedSize !== "all") {
      list = list.filter((p) =>
        p.variants.some((v) => v.size === selectedSize && v.stock > 0)
      );
    }
    if (selectedStyle !== "all") {
      list = list.filter((p) =>
        p.variants.some(
          (v) => v.sheetStyle === selectedStyle && v.stock > 0
        )
      );
    }
    if (maxPrice < 3500) {
      list = list.filter((p) => getMinPrice(p) <= maxPrice);
    }
    if (onlyBestsellers) {
      list = list.filter((p) => p.bestseller);
    }
    if (onlyInStock) {
      list = list.filter((p) => getTotalStock(p) > 0);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.colorName.toLowerCase().includes(q)
      );
    }

    switch (sort) {
      case "price-asc":
        list.sort((a, b) => getMinPrice(a) - getMinPrice(b));
        break;
      case "price-desc":
        list.sort((a, b) => getMinPrice(b) - getMinPrice(a));
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      case "newest":
        list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      default:
        list.sort(
          (a, b) =>
            Number(Boolean(a.isAccessory)) - Number(Boolean(b.isAccessory)) ||
            Number(b.featured) - Number(a.featured) ||
            Number(b.bestseller) - Number(a.bestseller)
        );
    }

    return list;
  }, [
    initialProducts,
    collection,
    selectedSize,
    selectedStyle,
    maxPrice,
    onlyBestsellers,
    onlyInStock,
    query,
    sort,
  ]);

  function resetFilters() {
    setCollection("all");
    setSelectedSize("all");
    setSelectedStyle("all");
    setMaxPrice(3500);
    setOnlyBestsellers(false);
    setOnlyInStock(false);
    setQuery("");
    setSort("featured");
    router.replace("/shop", { scroll: false });
  }

  const filterSidebar = (
    <div className="space-y-6">
      {/* Collection */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted mb-3">
          Collection
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setCollection("all")}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition ${
              collection === "all"
                ? "bg-ink text-cream font-semibold"
                : "text-ink hover:bg-oat"
            }`}
          >
            All Bedding &amp; Add-Ons ({initialProducts.length})
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setCollection(col.slug)}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm transition ${
                collection === col.slug
                  ? "bg-ink text-cream font-semibold"
                  : "text-ink hover:bg-oat"
              }`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      {/* Sheet Style */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted mb-3">
          Sheet Style
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {STYLES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStyle(st)}
              className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
                selectedStyle === st
                  ? "bg-sage-dark text-cream border-sage-dark"
                  : "bg-white text-ink border-sand hover:border-ink"
              }`}
            >
              {st === "all" ? "All" : st.replace(" Set", "")}
            </button>
          ))}
        </div>
      </div>

      {/* Bed Size */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted mb-3">
          Bed Size (6×3 ft to 6×7 ft)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedSize("all")}
            className={` py-2 px-3 rounded-xl text-xs font-semibold border transition ${
              selectedSize === "all"
                ? "bg-sage text-cream border-sage"
                : "bg-white text-ink border-sand hover:border-ink"
            }`}
          >
            Any Size
          </button>
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedSize(s)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                selectedSize === s
                  ? "bg-sage text-cream border-sage"
                  : "bg-white text-ink border-sand hover:border-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Price Ceiling */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            Starting Price Up To
          </h3>
          <span className="text-xs font-bold text-ink">
            Rs. {maxPrice.toLocaleString("en-LK")}
          </span>
        </div>
        <input
          type="range"
          min={1300}
          max={3500}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-sage"
        />
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-sand">
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={onlyBestsellers}
            onChange={(e) => setOnlyBestsellers(e.target.checked)}
            className="rounded accent-sage w-4 h-4"
          />
          <span>Bestsellers only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="rounded accent-sage w-4 h-4"
          />
          <span>In stock ready to ship</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 rounded-full border border-sand text-xs font-semibold text-muted hover:text-ink hover:border-ink transition"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-sand">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by pattern, 100% cotton, twill, pillow case..."
            className="w-full rounded-full bg-white border border-sand pl-10 pr-9 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-sage"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-sand text-sm font-medium text-ink"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <span className="text-xs sm:text-sm text-muted">
            Showing <strong className="text-ink">{filteredProducts.length}</strong>{" "}
            items
          </span>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-full bg-white border border-sand px-4 py-2.5 text-sm font-medium text-ink focus:outline-none focus:border-sage"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="lg:hidden my-6 p-5 rounded-3xl bg-white border border-sand">
          {filterSidebar}
        </div>
      )}

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28 p-6 rounded-3xl bg-white border border-sand/90 shadow-card">
            {filterSidebar}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-4">
              <h3 className="font-serif text-3xl text-ink">
                No bedding sets match your current filters
              </h3>
              <p className="text-sm text-muted max-w-md mx-auto">
                Try clearing one of your size, style, or price filters to view
                more Adaredi designs.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full bg-ink text-cream px-6 py-3 text-sm font-semibold hover:bg-sage-dark transition"
              >
                Show All Bedding
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
