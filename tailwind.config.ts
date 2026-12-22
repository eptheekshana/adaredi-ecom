import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Modern clean architectural palette (crisp studio white, cool mist, obsidian carbon, botanical emerald)
        cream: "#FFFFFF",
        oat: "#F4F5F7",
        sand: "#E4E7EC",
        stone: "#98A2B3",
        ink: "#0F172A",
        muted: "#64748B",
        sage: {
          DEFAULT: "#1F4D3A",
          dark: "#143628",
          light: "#ECFDF3",
        },
        terracotta: {
          DEFAULT: "#E11D48",
          dark: "#BE123C",
          light: "#FFF1F2",
        },
        gold: "#F59E0B",
      },
      fontFamily: {
        // Modern geometric sans-first typography across both sans & display headings
        serif: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        editorial: ['"Cormorant Garamond"', "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 20px 50px -12px rgba(15, 23, 42, 0.08)",
        card: "0 4px 24px -6px rgba(15, 23, 42, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
