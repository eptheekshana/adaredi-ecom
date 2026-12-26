"use client";

import React from "react";

const SPARKLES = Array.from({ length: 24 }).map((_, i) => ({
  id: i,
  left: `${(i * 4.15 + (i % 4) * 1.1) % 98}%`,
  delay: `${(i * 0.7) % 12}s`,
  duration: `${12 + (i % 6) * 2.4}s`,
  width: i % 4 === 0 ? 7 : i % 2 === 0 ? 5 : 4,
  height: i % 4 === 0 ? 3 : i % 2 === 0 ? 5 : 4,
  isRibbon: i % 4 === 0,
  tone:
    i % 3 === 0
      ? "from-amber-200 via-yellow-300 to-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]"
      : i % 3 === 1
        ? "from-amber-100 via-white to-amber-200 shadow-[0_0_8px_rgba(255,255,255,0.8)]"
        : "from-yellow-300 via-amber-400 to-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.65)]",
  opacity: i % 3 === 0 ? 0.68 : 0.45,
}));

export function NewYearAmbiance() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {SPARKLES.map((s) => (
        <span
          key={s.id}
          className={`newyear-sparkle absolute -top-4 ${
            s.isRibbon ? "rounded-sm" : "rounded-full"
          } bg-gradient-to-b ${s.tone}`}
          style={{
            left: s.left,
            width: `${s.width}px`,
            height: `${s.height}px`,
            opacity: s.opacity,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        />
      ))}
    </div>
  );
}
