"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatLKR, getMinPrice } from "@/lib/commerce";
import type { Product } from "@/server/types";

const QUICK_TERMS = [
  "Sage Peony",
  "100% Cotton",
  "Twill Cotton",
  "Lavender",
  "Pillow Case",
  "Kids Bear",
];

export function SearchModal() {
  const { isSearchOpen, closeSearch } = useStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSearch();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isSearchOpen, closeSearch]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url = query.trim()
          ? `/api/products?q=${encodeURIComponent(query.trim())}`
          : `/api/products?featured=true`;
        const res = await fetch(url);
        if (res.ok) {
          const data = (await res.json()) as { products: Product[] };
          setResults(data.products.slice(0, 6));
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-4">
      <div
        onClick={closeSearch}
        className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-white border border-zinc-200 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-100">
          <Search className="w-5 h-5 text-zinc-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bedsheets, 100% cotton, twill, peony..."
            className="flex-1 bg-transparent text-sm sm:text-base text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-semibold text-zinc-400 hover:text-zinc-900 px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={closeSearch}
            className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500 hover:text-zinc-950"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trending pills */}
        <div className="px-5 py-3 bg-zinc-50 border-b border-zinc-100 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mr-1">
            Quick:
          </span>
          {QUICK_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="text-xs font-medium px-3 py-1 rounded-full bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 transition"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="p-5 max-h-[58vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] uppercase tracking-wider font-bold text-zinc-400">
              {query.trim() ? `Results for "${query}"` : "Spotlight Bedding"}
            </span>
            <Link
              href={
                query.trim()
                  ? `/shop?q=${encodeURIComponent(query.trim())}`
                  : "/shop"
              }
              onClick={closeSearch}
              className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-zinc-400 py-8 text-center">
              Searching catalog...
            </p>
          ) : results.length === 0 ? (
            <p className="text-sm text-zinc-500 py-8 text-center">
              No bedding matched &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {results.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  onClick={closeSearch}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-zinc-50/70 border border-zinc-200/70 hover:border-zinc-950 hover:bg-white transition group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    className="w-14 h-14 rounded-xl object-cover bg-zinc-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-zinc-950 group-hover:text-emerald-800 truncate">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      {p.fabric}
                    </p>
                    <p className="text-xs font-extrabold text-zinc-900 mt-0.5">
                      From {formatLKR(getMinPrice(p))}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
