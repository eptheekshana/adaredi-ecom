"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface HeroSlide {
  id: string;
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  desktopImage: string;
  isSquareCrop?: boolean;
}

const SLIDES: HeroSlide[] = [
  {
    id: "fully-cotton",
    eyebrow: "ADAREDI • SLEEP BETTER, DREAM BIGGER",
    heading: "FULLY COTTON COLLECTION",
    subheading:
      "100\" extra-length pure cotton sets from Rs. 1,900 • Single to Super King",
    ctaLabel: "Shop Now",
    ctaHref: "/collections/fully-cotton",
    secondaryLabel: "Size & Price Chart",
    secondaryHref: "/size-guide",
    desktopImage: "/images/hero/real-bed-poster.jpg",
  },
  {
    id: "twill-discount",
    eyebrow: "CHRISTMAS SPECIAL OFFER • AUTOMATIC DISCOUNT",
    heading: "TWILL COTTON — RS. 100 OFF",
    subheading:
      "Flat & 360° Fitted sets starting at Rs. 1,300 • Pay in 3 × 0% with Mintpay & KOKO",
    ctaLabel: "Shop Now",
    ctaHref: "/collections/twill-cotton",
    secondaryLabel: "Shop All Sets",
    secondaryHref: "/shop",
    desktopImage: "/images/hero/real-stage-4.jpg",
  },
  {
    id: "botanical-edit",
    eyebrow: "1 BEDSHEET & 2 PILLOW CASES IN EVERY SET",
    heading: "BOTANICAL PRINT COLLECTION",
    subheading:
      "Breathable tropical weaves with islandwide Cash on Delivery across Sri Lanka",
    ctaLabel: "Shop Now",
    ctaHref: "/collections/botanical-nature",
    desktopImage: "/images/hero/botanical-hero.jpg",
  },
];

export function FoaHero() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeIndex]);

  const current = SLIDES[activeIndex];

  return (
    <section
      aria-label="Featured Collections"
      className="relative w-full h-[92svh] sm:h-[96svh] min-h-[580px] max-h-[1040px] overflow-hidden bg-zinc-950 text-white select-none"
    >
      {/* Full-Bleed Edge-to-Edge Slides */}
      {SLIDES.map((slide, idx) => {
        const active = idx === activeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
              active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.desktopImage}
              alt={slide.heading}
              className={`w-full h-full object-cover transition-transform duration-[7000ms] ease-out ${
                slide.isSquareCrop
                  ? "object-top scale-[1.09]"
                  : active
                    ? "scale-[1.04]"
                    : "scale-100"
              }`}
            />

            {/* FOA-Style Clean Minimalist Top & Bottom Scrim */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.06) 35%, rgba(0,0,0,0.14) 60%, rgba(0,0,0,0.58) 100%)",
              }}
            />
          </div>
        );
      })}

      {/* FOA-Style Bottom-Left Content Placement (content-bottom-left) */}
      <div className="relative z-20 w-full h-full flex items-end justify-start">
        <div className="w-full max-w-[960px] px-6 sm:px-12 lg:px-16 pb-12 sm:pb-16 lg:pb-20 space-y-3.5">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-white/85">
            {current.eyebrow}
          </p>

          <h1 className="text-3xl sm:text-5xl lg:text-[62px] font-semibold uppercase tracking-[0.03em] leading-[1.04] text-white">
            {current.heading}
          </h1>

          <p className="text-xs sm:text-base text-white/85 font-normal max-w-xl">
            {current.subheading}
          </p>

          {/* FOA-Style Minimalist White Outline Rectangular CTA Button */}
          <div className="pt-3 flex flex-wrap items-center gap-3">
            <Link
              href={current.ctaHref}
              className="inline-flex items-center justify-center px-9 py-3.5 border border-white text-white bg-transparent hover:bg-white hover:text-zinc-950 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300"
            >
              {current.ctaLabel}
            </Link>

            {current.secondaryLabel && current.secondaryHref && (
              <Link
                href={current.secondaryHref}
                className="inline-flex items-center justify-center px-7 py-3.5 bg-white/12 hover:bg-white hover:text-zinc-950 backdrop-blur-xs border border-white/35 text-white text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300"
              >
                {current.secondaryLabel}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* FOA vertical-slideshow Right-Edge Vertical Pagination Dots */}
      <div className="absolute right-5 sm:right-8 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-4">
        {SLIDES.map((s, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View slide ${idx + 1}: ${s.heading}`}
              className={`transition-all duration-300 rounded-full ${
                active
                  ? "w-2.5 h-7 bg-white"
                  : "w-2 h-2 bg-white/45 hover:bg-white/80"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
