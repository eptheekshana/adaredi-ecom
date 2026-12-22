"use client";

import React, { useState } from "react";
import { Snowflake } from "lucide-react";

const FLAKES = Array.from({ length: 26 }).map((_, i) => ({
  id: i,
  left: `${(i * 3.85 + (i % 3) * 1.2) % 98}%`,
  delay: `${(i * 0.65) % 11}s`,
  duration: `${11 + (i % 6) * 2.2}s`,
  size: i % 3 === 0 ? 7 : i % 2 === 0 ? 5 : 4,
  opacity: i % 3 === 0 ? 0.65 : 0.42,
}));

export function ChristmasAmbiance() {
  const [snowEnabled, setSnowEnabled] = useState(true);

  return (
    <>
      {snowEnabled && (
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
      )}

      {/* Subtle Floating Festive Snow Toggle Pill (bottom-left) */}
      <button
        type="button"
        onClick={() => setSnowEnabled((s) => !s)}
        title={snowEnabled ? "Pause festive snowfall" : "Enable festive snowfall"}
        className={`fixed bottom-5 left-5 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border shadow-md backdrop-blur-md transition ${
          snowEnabled
            ? "bg-red-900/90 text-amber-100 border-amber-300/40 hover:bg-red-950"
            : "bg-white/90 text-zinc-600 border-zinc-200 hover:text-zinc-950"
        }`}
      >
        <Snowflake className="w-3.5 h-3.5" />
        <span>{snowEnabled ? "Festive Snow: On" : "Festive Snow: Off"}</span>
      </button>
    </>
  );
}
