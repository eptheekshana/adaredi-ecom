"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  Ruler,
  Sparkles,
} from "lucide-react";
import {
  EXTRA_PILLOWCASE_PRICE,
  formatLKR,
  FULLY_COTTON_EXTRA_PILLOWCASE_PRICE,
  FULLY_COTTON_SPEC,
  MAX_EXTRA_PILLOWCASES_PER_DESIGN,
  TWILL_COTTON_SPEC,
} from "@/lib/commerce";

const BED_VISUAL_SCALE: Record<string, { widthPct: number; ftWidth: number }> = {
  Single: { widthPct: 46, ftWidth: 3 },
  Double: { widthPct: 58, ftWidth: 4 },
  Queen: { widthPct: 72, ftWidth: 5 },
  King: { widthPct: 86, ftWidth: 6 },
  "Super King": { widthPct: 100, ftWidth: 7 },
};

export function ModernSizeGuideClient() {
  const [selectedSize, setSelectedSize] = useState<string>("Queen");
  const [activeTab, setActiveTab] = useState<"both" | "fully" | "twill">(
    "both"
  );

  const fcRow =
    FULLY_COTTON_SPEC.find((r) => r.size === selectedSize) ||
    FULLY_COTTON_SPEC[2];
  const tcRow =
    TWILL_COTTON_SPEC.find((r) => r.size === selectedSize) ||
    TWILL_COTTON_SPEC[2];
  const vis = BED_VISUAL_SCALE[selectedSize] || BED_VISUAL_SCALE.Queen;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 space-y-16">
      {/* Modern Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-800">
            <Ruler className="w-3.5 h-3.5 text-emerald-700" />
            Official Size Charts &amp; Price Lists
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-950">
            Find your exact fit &amp; price.
          </h1>
          <p className="text-sm sm:text-base text-zinc-500">
            Every Adaredi set, from Single (6×3 ft) to Super King (6×7 ft),
            includes{" "}
            <strong className="text-zinc-900">
              1 Bedsheet &amp; 2 Matching Pillow Cases
            </strong>
            .
          </p>
        </div>

        {/* Segmented Filter */}
        <div className="inline-flex p-1 rounded-full bg-zinc-100 border border-zinc-200 self-start">
          {[
            { id: "both" as const, label: "Compare Both" },
            { id: "fully" as const, label: "100% Cotton" },
            { id: "twill" as const, label: "Twill Cotton" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                activeTab === t.id
                  ? "bg-white text-zinc-950 shadow-2xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Bed Size Visualizer & Instant Price Calculator Bento */}
      <section className="rounded-[32px] bg-zinc-50 border border-zinc-200/80 p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Interactive Size Finder
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-0.5">
              Select your Sri Lankan mattress size
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white border border-zinc-200">
            {FULLY_COTTON_SPEC.map((row) => {
              const active = row.size === selectedSize;
              return (
                <button
                  key={row.size}
                  type="button"
                  onClick={() => setSelectedSize(row.size)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    active
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50"
                  }`}
                >
                  {row.size}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Proportional Architectural Bed Diagram */}
          <div className="lg:col-span-4 rounded-3xl bg-white border border-zinc-200/80 p-6 flex flex-col items-center justify-between gap-6">
            <div className="w-full flex items-center justify-between text-xs text-zinc-500 font-medium">
              <span>Proportional Bed Footprint</span>
              <strong className="text-zinc-950 font-bold">
                {fcRow.bedSize}
              </strong>
            </div>

            <div className="w-full flex-1 flex items-center justify-center py-4">
              <div
                className="h-44 rounded-2xl bg-emerald-50 border-2 border-emerald-700/40 relative flex flex-col items-center justify-between p-3 transition-all duration-300 shadow-inner"
                style={{ width: `${vis.widthPct}%` }}
              >
                {/* Two Pillows Graphic */}
                <div className="w-full grid grid-cols-2 gap-2">
                  <div className="h-7 rounded-lg bg-white border border-emerald-700/30 shadow-2xs" />
                  <div className="h-7 rounded-lg bg-white border border-emerald-700/30 shadow-2xs" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-extrabold text-zinc-950">
                    {selectedSize}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-900">
                    6 ft × {vis.ftWidth} ft Bed
                  </p>
                </div>
                <div className="w-full h-3 rounded-full bg-emerald-700/20" />
              </div>
            </div>

            <p className="text-xs text-zinc-500 text-center">
              Includes <strong>1 Bedsheet</strong> +{" "}
              <strong>2 Matching Pillow Cases</strong>
            </p>
          </div>

          {/* Instant 100% Cotton Pricing Card */}
          <div className="lg:col-span-4 rounded-3xl bg-zinc-950 text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold">
                100&quot; Extra-Length Sheet
              </span>
              <h3 className="text-xl font-extrabold">
                100% Fully Cotton ({selectedSize})
              </h3>
              <p className="text-xs text-zinc-400">
                Sheet Dimensions:{" "}
                <strong className="text-white">{fcRow.sheetSize}</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
                <span className="text-[11px] text-zinc-400 block">Flat Set</span>
                <span className="text-xl font-extrabold text-white mt-0.5 block">
                  {formatLKR(fcRow.flatPrice)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/30">
                <span className="text-[11px] text-emerald-300 block">
                  Fitted Set
                </span>
                <span className="text-xl font-extrabold text-emerald-300 mt-0.5 block">
                  {formatLKR(fcRow.fittedPrice)}
                </span>
              </div>
            </div>

            <Link
              href="/collections/fully-cotton"
              className="w-full rounded-full bg-white text-zinc-950 py-3 text-xs font-bold text-center hover:bg-emerald-300 transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Shop 100% Cotton {selectedSize}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Instant Twill Cotton Special Discount Card */}
          <div className="lg:col-span-4 rounded-3xl bg-white border border-zinc-200 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-1 rounded-full bg-red-50 text-red-900 border border-red-200 text-[11px] font-bold">
                Rs. 100 Off Every Set • 90&quot; Length
              </span>
              <h3 className="text-xl font-extrabold text-zinc-950">
                Twill Cotton ({selectedSize})
              </h3>
              <p className="text-xs text-zinc-500">
                Sheet Dimensions:{" "}
                <strong className="text-zinc-950">{tcRow.sheetSize}</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80">
                <span className="text-[11px] text-zinc-500 block">Flat Set</span>
                <span className="text-xl font-extrabold text-zinc-950 mt-0.5 block">
                  {formatLKR(tcRow.flatPrice)}
                </span>
                {tcRow.flatCompareAt && (
                  <span className="text-[11px] text-zinc-400 line-through block">
                    {formatLKR(tcRow.flatCompareAt)}
                  </span>
                )}
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <span className="text-[11px] text-emerald-800 block">
                  Fitted Set
                </span>
                <span className="text-xl font-extrabold text-emerald-900 mt-0.5 block">
                  {formatLKR(tcRow.fittedPrice)}
                </span>
                {tcRow.fittedCompareAt && (
                  <span className="text-[11px] text-zinc-400 line-through block">
                    {formatLKR(tcRow.fittedCompareAt)}
                  </span>
                )}
              </div>
            </div>

            <Link
              href="/collections/twill-cotton"
              className="w-full rounded-full bg-zinc-950 text-white py-3 text-xs font-bold text-center hover:bg-emerald-900 transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Shop Twill Cotton {selectedSize}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Complete Specification Tables */}
      <div className="space-y-12">
        {(activeTab === "both" || activeTab === "fully") && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  100&quot; Sheet Length • Pure Breathable Weave
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
                  100% Fully Cotton Collection: Official Chart
                </h2>
              </div>
              <Link
                href="/collections/fully-cotton"
                className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1"
              >
                <span>Browse 100% Cotton Sets</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-950 text-white text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-4 px-6">Size</th>
                      <th className="py-4 px-6">Bed Size</th>
                      <th className="py-4 px-6">Sheet Size</th>
                      <th className="py-4 px-6">Flat Set</th>
                      <th className="py-4 px-6">Fitted Set</th>
                      <th className="py-4 px-6">Included</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {FULLY_COTTON_SPEC.map((row) => (
                      <tr
                        key={row.size}
                        onClick={() => setSelectedSize(row.size)}
                        className={`cursor-pointer transition ${
                          selectedSize === row.size
                            ? "bg-emerald-50/50"
                            : "hover:bg-zinc-50"
                        }`}
                      >
                        <td className="py-4 px-6 font-bold text-zinc-950">
                          {row.size}
                        </td>
                        <td className="py-4 px-6 text-zinc-600">{row.bedSize}</td>
                        <td className="py-4 px-6 font-mono text-xs text-zinc-600">
                          {row.sheetSize}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-extrabold text-zinc-950">
                            {formatLKR(row.flatPrice)}
                          </span>
                          {row.flatCompareAt && (
                            <span className="text-xs text-zinc-400 line-through ml-2">
                              {formatLKR(row.flatCompareAt)}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-extrabold text-emerald-800">
                            {formatLKR(row.fittedPrice)}
                          </span>
                          {row.fittedCompareAt && (
                            <span className="text-xs text-zinc-400 line-through ml-2">
                              {formatLKR(row.fittedCompareAt)}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-xs text-zinc-500">
                          1 Sheet + 2 Pillow Cases
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="inline-flex items-center gap-2 font-bold text-zinc-950">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  Extra Matching Pillow Case:{" "}
                  {formatLKR(FULLY_COTTON_EXTRA_PILLOWCASE_PRICE)} (Each • Max{" "}
                  {MAX_EXTRA_PILLOWCASES_PER_DESIGN} per design online)
                </span>
                <Link
                  href="/products/extra-matching-pillow-case"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 hover:underline"
                >
                  <span>Order Extra Pillow Cases</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {(activeTab === "both" || activeTab === "twill") && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-red-800">
                  90&quot; Sheet Length • Rs. 100 Discount Applied on Every Set
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
                  Twill Cotton Collection: Special Discount Price List
                </h2>
              </div>
              <Link
                href="/collections/twill-cotton"
                className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1"
              >
                <span>Browse Twill Cotton Sets</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-3xl bg-white border border-zinc-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-100 border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-700">
                    <tr>
                      <th className="py-4 px-6">Size</th>
                      <th className="py-4 px-6">Bed Size</th>
                      <th className="py-4 px-6">Sheet Size</th>
                      <th className="py-4 px-6">Flat Set (Discount)</th>
                      <th className="py-4 px-6">Fitted Set (Discount)</th>
                      <th className="py-4 px-6">Included</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {TWILL_COTTON_SPEC.map((row) => (
                      <tr
                        key={row.size}
                        onClick={() => setSelectedSize(row.size)}
                        className={`cursor-pointer transition ${
                          selectedSize === row.size
                            ? "bg-emerald-50/50"
                            : "hover:bg-zinc-50"
                        }`}
                      >
                        <td className="py-4 px-6 font-bold text-zinc-950">
                          {row.size}
                        </td>
                        <td className="py-4 px-6 text-zinc-600">{row.bedSize}</td>
                        <td className="py-4 px-6 font-mono text-xs text-zinc-600">
                          {row.sheetSize}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-extrabold text-zinc-950">
                            {formatLKR(row.flatPrice)}
                          </span>
                          {row.flatCompareAt && (
                            <span className="text-xs text-zinc-400 line-through ml-2">
                              {formatLKR(row.flatCompareAt)}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-extrabold text-emerald-800">
                            {formatLKR(row.fittedPrice)}
                          </span>
                          {row.fittedCompareAt && (
                            <span className="text-xs text-zinc-400 line-through ml-2">
                              {formatLKR(row.fittedCompareAt)}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-xs text-zinc-500">
                          1 Sheet + 2 Pillow Cases
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 bg-emerald-50/70 border-t border-emerald-100 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="inline-flex items-center gap-2 font-bold text-zinc-950">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  Extra Matching Pillow Case: {formatLKR(EXTRA_PILLOWCASE_PRICE)}{" "}
                  (Each • Max {MAX_EXTRA_PILLOWCASES_PER_DESIGN} per design
                  online)
                </span>
                <Link
                  href="/products/extra-matching-pillow-case"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 hover:underline"
                >
                  <span>Order Extra Pillow Cases</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Official Printed Reference Cards Bento */}
      <section className="space-y-6 pt-6 border-t border-zinc-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
              <Layers className="w-3.5 h-3.5" />
              Printable Cards
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
              Official Adaredi Reference Sheets
            </h2>
          </div>
          <p className="text-xs text-zinc-500">
            Save or share our official size &amp; price cards
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[
            {
              src: "/images/charts/fully-cotton-size-chart.jpg",
              alt: "Adaredi Fully Cotton Collection Size Chart",
            },
            {
              src: "/images/charts/fully-cotton-price-list.jpg",
              alt: "Adaredi 100% Cotton Bedsheet Sets Price List",
            },
            {
              src: "/images/charts/twill-cotton-size-chart.jpg",
              alt: "Adaredi Twill Cotton Collection Size Chart",
            },
            {
              src: "/images/charts/twill-cotton-price-list.jpg",
              alt: "Adaredi Twill Cotton Special Discount Price List",
            },
          ].map((card) => (
            <div
              key={card.src}
              className="rounded-3xl overflow-hidden border border-zinc-200 bg-zinc-50 p-2 shadow-2xs hover:shadow-md transition"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.src}
                alt={card.alt}
                className="w-full h-auto rounded-2xl object-cover"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
