"use client";

import React from "react";

const FLAKES = Array.from({ length: 26 }).map((_, i) => ({
  id: i,
  left: `${(i * 3.85 + (i % 3) * 1.2) % 98}%`,
  delay: `${(i * 0.65) % 11}s`,
  duration: `${11 + (i % 6) * 2.2}s`,
  size: i % 3 === 0 ? 7 : i % 2 === 0 ? 5 : 4,
  opacity: i % 3 === 0 ? 0.65 : 0.42,
}));

export function ChristmasAmbiance() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="christmas-flake absolute -top-4 rounded-full bg-gradient-to-b from-white via-sky-50 to-amber-100 shadow-[0_0_8px_rgba(255,255,255,0.9)]"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDelay: f.delay,
            animationDuration: f.duration,
          }}
        />
      ))}
    </div>
  );
}
