import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Ruler } from "lucide-react";
import { readStore } from "@/server/db";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Cotton Bedsheets & Bedding Sets",
  description:
    "Browse Adaredi's complete collection of 100% Fully Cotton (from Rs. 1,900) and Twill Cotton (from Rs. 1,300) Flat & Fitted bedsheet sets across Sri Lanka.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    collection?: string;
    q?: string;
    sort?: string;
    bestseller?: string;
  }>;
}) {
  const params = await searchParams;
  const store = await readStore();

  return (
    <div>
      {/* Modern Architectural Header */}
      <div className="bg-zinc-50 border-b border-zinc-200/80 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-white border border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Adaredi Flagship Catalog
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-950">
              All Bedsheets &amp; Bedding Suites
            </h1>
            <p className="text-sm sm:text-base text-zinc-500 max-w-2xl">
              100% Fully Cotton &amp; Twill Cotton sets in Flat and 360° Fitted
              styles, from Single (6×3 ft) to Super King (6×7 ft). Every set
              includes 1 Bedsheet &amp; 2 Pillow Cases.
            </p>
          </div>

          <Link
            href="/size-guide"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-zinc-200 text-xs font-bold text-zinc-900 hover:border-zinc-950 transition self-start md:self-auto shadow-2xs"
          >
            <Ruler className="w-3.5 h-3.5 text-emerald-700" />
            <span>Compare Sizes &amp; Prices</span>
          </Link>
        </div>
      </div>

      <ShopCatalogClient
        initialProducts={store.products}
        collections={store.collections}
        initialCollection={params.collection || "all"}
        initialQuery={params.q || ""}
        initialSort={params.sort || "featured"}
        initialBestseller={params.bestseller === "true"}
      />
    </div>
  );
}
