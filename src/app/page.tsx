import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Truck,
} from "lucide-react";
import { readStore } from "@/server/db";
import { ProductCard } from "@/components/product/ProductCard";
import { FoaHero } from "@/components/home/FoaHero";

export const dynamic = "force-dynamic";

const FILMSTRIP_STEPS = [
  {
    step: "01",
    title: "Plush Mattress Fit",
    desc: "Tailored for Single (6×3 ft) up to Super King (6×7 ft)",
    img: "/images/hero/real-stage-1.jpg",
  },
  {
    step: "02",
    title: "Air-Light Pure Cotton",
    desc: "100\" extra-length 100% Cotton or 90\" diagonal Twill",
    img: "/images/hero/real-stage-2.jpg",
  },
  {
    step: "03",
    title: "Flat or 360° Fitted",
    desc: "Choose classic hotel tuck or all-around elastic grip",
    img: "/images/hero/real-stage-3.jpg",
  },
  {
    step: "04",
    title: "2 Pillow Cases Included",
    desc: "Every size includes 2 matching cases (+Rs. 220 extras)",
    img: "/images/hero/real-stage-4.jpg",
  },
];

export default async function HomePage() {
  const store = await readStore();
  const realSpotlight = store.products
    .filter((p) => p.images[0]?.includes("/images/real/"))
    .slice(0, 3);
  const twillSets = store.products.filter(
    (p) => p.fabricTier === "twill-cotton" && !p.isAccessory
  );
  const twillHighlights = twillSets.slice(0, 8);
  const topReviews = store.reviews.slice(0, 3);

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* 1. FOA-Style Full-Bleed 100dvh Hero Slideshow */}
      <div>
        <FoaHero />

        {/* Modern Minimal Bento Trust Strip */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                icon: Sun,
                title: "Tropical Breathable Weave",
                desc: "Zero synthetic heat-trap; cool all night.",
              },
              {
                icon: Layers,
                title: "1 Sheet + 2 Pillow Cases",
                desc: "Complete 3-piece set in every bed size.",
              },
              {
                icon: Truck,
                title: "Islandwide COD Delivery",
                desc: "Colombo Rs. 420 • Islandwide Rs. 500.",
              },
              {
                icon: RefreshCw,
                title: "7-Day Easy Size Exchange",
                desc: "Quick exchange across all 25 districts.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-50 border border-zinc-200/70"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-zinc-200/80 text-zinc-900 flex items-center justify-center shrink-0 shadow-2xs">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-zinc-950">
                    {item.title}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. New Year Seasonal Suite Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-[30px] overflow-hidden bg-gradient-to-r from-[#0F172A] via-[#143628] to-[#3B2610] text-white p-7 sm:p-10 lg:p-12 border border-amber-300/35 shadow-soft flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-300/20 border border-amber-300/40 text-amber-200 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Happy New Year • Sri Lanka Seasonal Offer</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Start the New Year with cool, breathable sleep.
            </h2>
            <p className="text-sm sm:text-base text-amber-50/85 leading-relaxed">
              Enjoy an automatic{" "}
              <strong className="text-amber-300">Rs. 100 discount</strong>{" "}
              across our entire <strong>Twill Cotton Collection</strong>{" "}
              (starting at Rs. 1,300, reduced from Rs. 1,400), with islandwide
              delivery across Sri Lanka!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/collections/twill-cotton"
              className="inline-flex items-center gap-2 rounded-full bg-amber-300 text-zinc-950 px-7 py-3.5 text-sm font-extrabold hover:bg-white transition shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>Shop Twill (Rs. 100 Off)</span>
            </Link>
            <Link
              href="/collections/fully-cotton"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white px-5 py-3.5 text-xs font-bold transition"
            >
              <span>Shop 100% Cotton</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Real Photography Studio Releases */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Studio Photography Series
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Signature 100% Cotton Botanicals
            </h2>
          </div>
          <Link
            href="/collections/fully-cotton"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-900 hover:text-emerald-800 transition"
          >
            <span>Explore 100% Cotton</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {realSpotlight.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Modern Side-by-Side Fabric Tier Bento ("Choose Your Weave") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 100% Fully Cotton Bento */}
          <div className="rounded-[30px] bg-zinc-950 text-white p-8 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                  100&quot; Extra-Length Sheet
                </span>
                <span className="text-xs font-semibold text-emerald-400">
                  Single → Super King
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                100% Fully Cotton Collection
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Our flagship extra-long 100-inch pure cotton weave for thick
                mattresses and breathable luxury comfort.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-zinc-300 pt-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Flat Set: Rs. 1,900 – Rs. 2,900</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Fitted Set: Rs. 2,300 – Rs. 3,300</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Includes 1 Bedsheet &amp; 2 Pillow Cases</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Extra Matching Pillow Cases: Rs. 250 (Each)</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 relative z-10">
              <Link
                href="/collections/fully-cotton"
                className="inline-flex items-center gap-2 rounded-full bg-white text-zinc-950 px-6 py-3 text-xs font-bold hover:bg-emerald-300 transition"
              >
                <span>Shop 100% Cotton</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products/extra-matching-pillow-case"
                className="text-xs font-semibold text-zinc-400 hover:text-white underline underline-offset-4"
              >
                + Extra Pillow Cases (Rs. 250)
              </Link>
            </div>
          </div>

          {/* Twill Cotton Special Discount Bento */}
          <div className="rounded-[30px] bg-emerald-950 text-white p-8 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-xs font-bold">
                  Rs. 100 Discount on Every Set
                </span>
                <span className="text-xs font-semibold text-emerald-300">
                  90&quot; Sheet Length
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Twill Cotton Collection
              </h3>
              <p className="text-sm text-emerald-100/75 leading-relaxed">
                Soft, crease-resistant diagonal-weave Twill Cotton engineered
                for everyday durability and effortless washing.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-emerald-100 pt-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Flat Set: Rs. 1,300 – Rs. 1,950</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Fitted Set: Rs. 1,800 – Rs. 2,350</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Extra Matching Pillow Cases: Rs. 220 (Each)</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 relative z-10">
              <Link
                href="/collections/twill-cotton"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-400 text-zinc-950 px-6 py-3 text-xs font-bold hover:bg-white transition"
              >
                <span>Shop Twill Discount</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products/extra-matching-pillow-case"
                className="text-xs font-semibold text-emerald-200 hover:text-white underline underline-offset-4"
              >
                + Extra Pillow Cases (Rs. 220)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Photorealistic 4-Step Bedding Ritual Filmstrip */}
      <section className="bg-zinc-50 border-y border-zinc-200/70 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Designed for Effortless Bed-Making
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight mt-1">
                Dressed in four simple steps.
              </h2>
            </div>
            <Link
              href="/size-guide"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-900 hover:text-emerald-800"
            >
              <span>Check Your Bed Size</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FILMSTRIP_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-3xl bg-white border border-zinc-200/80 overflow-hidden shadow-2xs group"
              >
                <div className="aspect-[16/10] bg-zinc-100 overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.img}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-zinc-950/80 backdrop-blur-md text-white text-[11px] font-mono font-bold">
                    {s.step}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-bold text-zinc-950">{s.title}</h3>
                  <p className="text-xs text-zinc-500 mt-1">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Available Twill Cotton Collection (All 26 Designs) */}
      <section
        id="collections"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              {twillSets.length} Available Prints • Rs. 100 Off Every Set
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Twill Cotton Studio Collection
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/collections/twill-cotton"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-zinc-950 transition"
            >
              <span>View All {twillSets.length} Twill Designs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-600 hover:text-zinc-950 transition"
            >
              <span>Full {store.products.length}-Item Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {twillHighlights.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. Modern Bento Collections Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Browse by Mood
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight mt-1">
            Curated Collections
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {store.collections.map((col, idx) => (
            <Link
              key={col.id}
              href={`/collections/${col.slug}`}
              className={`group rounded-3xl overflow-hidden bg-zinc-50 border border-zinc-200/80 hover:border-zinc-300 transition-all hover:shadow-lg flex flex-col justify-between ${
                idx === 0 ? "md:col-span-2 lg:col-span-2" : ""
              }`}
            >
              {col.slug === "twill-cotton" ? (
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-1.5 bg-white">
                  <div className="aspect-[16/9] lg:aspect-auto w-full h-full bg-zinc-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={col.image}
                      alt={col.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="aspect-[16/9] lg:aspect-auto w-full h-full bg-zinc-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/products/twill-studio/twill-1081.jpg"
                      alt={`${col.name} featured print`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="aspect-[16/9] flex-1 w-full bg-zinc-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={col.image}
                    alt={col.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}
              <div className="p-5 bg-white flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-zinc-950 group-hover:text-emerald-800 transition">
                    {col.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">{col.subtitle}</p>
                </div>
                <span className="w-9 h-9 rounded-full bg-zinc-100 group-hover:bg-zinc-950 group-hover:text-white flex items-center justify-center transition shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. Verified Customer Bento Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[32px] bg-zinc-50 border border-zinc-200/80 p-8 sm:p-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <ShieldCheck className="w-4 h-4" />
                4.9 / 5 Islandwide Rating
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight mt-1">
                Loved in Sri Lankan Bedrooms
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {topReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-3xl bg-white p-6 border border-zinc-200/80 flex flex-col justify-between gap-5 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 leading-snug">
                    &ldquo;{rev.title}&rdquo;
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>

                <div className="pt-4 border-t border-zinc-100 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-zinc-950">{rev.authorName}</p>
                    <p className="text-zinc-500">{rev.location}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold">
                    Verified
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
