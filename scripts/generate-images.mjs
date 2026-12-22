import fs from "node:fs/promises";
import path from "node:path";

const PUBLIC_DIR = path.join(process.cwd(), "public", "images");

const PRODUCTS = [
  {
    slug: "ginkgo-leaf-pattern-striped-bedsheet-set",
    title: "Ginkgo Leaf Striped",
    subtitle: "300 TC Combed Cotton",
    bg: "#F3EFE6",
    sheetBase: "#FAF7F0",
    sheetFold: "#E8E3D5",
    accent: "#6A7E69",
    accent2: "#C7A35B",
    motif: "ginkgo",
  },
  {
    slug: "cottage-bloom-blue-plaid-bedding-set",
    title: "Cottage Bloom Plaid",
    subtitle: "Yarn-Dyed Twill Cotton",
    bg: "#EDF2F6",
    sheetBase: "#F6F9FC",
    sheetFold: "#D6E3EE",
    accent: "#5A7D9A",
    accent2: "#D99B82",
    motif: "plaid",
  },
  {
    slug: "adaredi-dreamy-ocean-sheet-set",
    title: "Dreamy Ocean Weave",
    subtitle: "Cooling Coastal Cotton",
    bg: "#E9F2F3",
    sheetBase: "#F4FAFA",
    sheetFold: "#CBE2E5",
    accent: "#3F7C85",
    accent2: "#8BB8BE",
    motif: "waves",
  },
  {
    slug: "pastel-petals-botanical-bedsheet-set",
    title: "Pastel Petals Botanical",
    subtitle: "Soft Reactive-Print Cotton",
    bg: "#F7EFEF",
    sheetBase: "#FDF9F8",
    sheetFold: "#EFE0DF",
    accent: "#C6868E",
    accent2: "#7E9380",
    motif: "petals",
  },
  {
    slug: "golden-meadow-good-day-fitted-bedding-set",
    title: "Golden Meadow Fitted",
    subtitle: "Deep-Pocket Elastic Cotton",
    bg: "#F7F1E3",
    sheetBase: "#FCF9F1",
    sheetFold: "#EFE2C4",
    accent: "#C8963E",
    accent2: "#7A8B68",
    motif: "meadow",
  },
  {
    slug: "love-and-wow-playful-bear-bedding-set",
    title: "Love & Wow Playful Bear",
    subtitle: "Hypoallergenic Kids Cotton",
    bg: "#F5EDE3",
    sheetBase: "#FBF7F2",
    sheetFold: "#E8D8C6",
    accent: "#9E6B47",
    accent2: "#D4A373",
    motif: "bears",
  },
  {
    slug: "playful-whales-bedding-set",
    title: "Playful Whales Set",
    subtitle: "Breathable Kids Twill",
    bg: "#EAF0F6",
    sheetBase: "#F7FAFD",
    sheetFold: "#D2E0EE",
    accent: "#365B7D",
    accent2: "#7BA7CC",
    motif: "whales",
  },
  {
    slug: "soft-twill-baby-nursery-cloud-set",
    title: "Nursery Cloud & Stars",
    subtitle: "Ultra-Gentle Baby Twill",
    bg: "#F2F1EE",
    sheetBase: "#FAF9F6",
    sheetFold: "#E3E0D8",
    accent: "#8A8E99",
    accent2: "#D2B47C",
    motif: "clouds",
  },
  {
    slug: "pure-twill-cotton-essential-warm-sand",
    title: "Pure Twill — Warm Sand",
    subtitle: "Signature Diagonal Weave",
    bg: "#F2EAE0",
    sheetBase: "#E8DCCB",
    sheetFold: "#D6C5AE",
    accent: "#9C8265",
    accent2: "#C2AD92",
    motif: "twill",
  },
  {
    slug: "pure-twill-cotton-essential-eucalyptus-sage",
    title: "Pure Twill — Eucalyptus",
    subtitle: "Signature Diagonal Weave",
    bg: "#E9EFE9",
    sheetBase: "#CFDCD0",
    sheetFold: "#B7C9B9",
    accent: "#526654",
    accent2: "#849A86",
    motif: "twill",
  },
  {
    slug: "hotel-collection-satin-stripe-ivory",
    title: "Hotel 400TC Satin Stripe",
    subtitle: "Crisp Luxury Sateen",
    bg: "#F5F3EE",
    sheetBase: "#FDFCFA",
    sheetFold: "#EBE6DC",
    accent: "#B8AA92",
    accent2: "#D8CEBC",
    motif: "satin",
  },
  {
    slug: "terracotta-linen-blend-duvet-cover-set",
    title: "Terracotta Cotton Weave",
    subtitle: "100% Fully Cotton Set",
    bg: "#F6EAE4",
    sheetBase: "#D68C72",
    sheetFold: "#BE7257",
    accent: "#8F4A33",
    accent2: "#E7B4A0",
    motif: "linen",
  },
  {
    slug: "extra-matching-pillow-case",
    title: "Extra Pillow Case",
    subtitle: "Twill & Pure Cotton • Each",
    bg: "#F2EFE9",
    sheetBase: "#FAF8F4",
    sheetFold: "#E4DFD3",
    accent: "#5F7161",
    accent2: "#C89D54",
    motif: "twill",
  },
];

function renderPatternDef(id, motif, accent, accent2, base) {
  switch (motif) {
    case "ginkgo":
      return `
      <pattern id="${id}" width="80" height="80" patternUnits="userSpaceOnUse">
        <rect width="80" height="80" fill="${base}" />
        <line x1="20" y1="0" x2="20" y2="80" stroke="${accent}" stroke-opacity="0.14" stroke-width="1.5"/>
        <line x1="60" y1="0" x2="60" y2="80" stroke="${accent}" stroke-opacity="0.14" stroke-width="1.5"/>
        <path d="M26 46 C18 32, 30 18, 40 26 C48 18, 60 32, 50 46 Z" fill="${accent}" fill-opacity="0.28"/>
        <path d="M38 46 L38 58" stroke="${accent}" stroke-width="1.6" stroke-opacity="0.45"/>
        <circle cx="62" cy="22" r="5" fill="${accent2}" fill-opacity="0.35"/>
      </pattern>`;
    case "plaid":
      return `
      <pattern id="${id}" width="64" height="64" patternUnits="userSpaceOnUse">
        <rect width="64" height="64" fill="${base}" />
        <rect x="0" y="0" width="32" height="64" fill="${accent}" fill-opacity="0.10" />
        <rect x="0" y="0" width="64" height="32" fill="${accent}" fill-opacity="0.10" />
        <line x1="16" y1="0" x2="16" y2="64" stroke="${accent}" stroke-opacity="0.22" stroke-width="1"/>
        <line x1="0" y1="16" x2="64" y2="16" stroke="${accent}" stroke-opacity="0.22" stroke-width="1"/>
        <circle cx="48" cy="48" r="4.5" fill="${accent2}" fill-opacity="0.55"/>
        <circle cx="48" cy="48" r="2" fill="#FFF8F0"/>
      </pattern>`;
    case "waves":
      return `
      <pattern id="${id}" width="90" height="54" patternUnits="userSpaceOnUse">
        <rect width="90" height="54" fill="${base}" />
        <path d="M0 18 Q22.5 6, 45 18 T90 18" fill="none" stroke="${accent}" stroke-opacity="0.26" stroke-width="2.5"/>
        <path d="M0 38 Q22.5 26, 45 38 T90 38" fill="none" stroke="${accent2}" stroke-opacity="0.35" stroke-width="2"/>
      </pattern>`;
    case "petals":
      return `
      <pattern id="${id}" width="76" height="76" patternUnits="userSpaceOnUse">
        <rect width="76" height="76" fill="${base}" />
        <ellipse cx="26" cy="26" rx="9" ry="5" transform="rotate(-30 26 26)" fill="${accent}" fill-opacity="0.32"/>
        <ellipse cx="34" cy="30" rx="8" ry="4.5" transform="rotate(25 34 30)" fill="${accent}" fill-opacity="0.24"/>
        <ellipse cx="56" cy="54" rx="8" ry="4" transform="rotate(-45 56 54)" fill="${accent2}" fill-opacity="0.30"/>
        <circle cx="30" cy="28" r="2.2" fill="${accent2}" fill-opacity="0.5"/>
      </pattern>`;
    case "meadow":
      return `
      <pattern id="${id}" width="72" height="72" patternUnits="userSpaceOnUse">
        <rect width="72" height="72" fill="${base}" />
        <circle cx="24" cy="24" r="6" fill="${accent}" fill-opacity="0.30"/>
        <circle cx="24" cy="24" r="2.5" fill="${accent}" fill-opacity="0.6"/>
        <path d="M24 30 L24 44" stroke="${accent2}" stroke-width="1.5" stroke-opacity="0.45"/>
        <circle cx="54" cy="48" r="5" fill="${accent}" fill-opacity="0.25"/>
        <path d="M50 56 Q54 49 58 56" fill="none" stroke="${accent2}" stroke-width="1.5" stroke-opacity="0.4"/>
      </pattern>`;
    case "bears":
      return `
      <pattern id="${id}" width="84" height="84" patternUnits="userSpaceOnUse">
        <rect width="84" height="84" fill="${base}" />
        <circle cx="33" cy="32" r="5" fill="${accent}" fill-opacity="0.30"/>
        <circle cx="51" cy="32" r="5" fill="${accent}" fill-opacity="0.30"/>
        <circle cx="42" cy="42" r="12" fill="${accent}" fill-opacity="0.34"/>
        <ellipse cx="42" cy="45" rx="5" ry="3.8" fill="#FFF9F2" fill-opacity="0.8"/>
        <circle cx="42" cy="44" r="1.6" fill="${accent}" fill-opacity="0.7"/>
      </pattern>`;
    case "whales":
      return `
      <pattern id="${id}" width="96" height="72" patternUnits="userSpaceOnUse">
        <rect width="96" height="72" fill="${base}" />
        <path d="M24 42 C24 28, 48 26, 56 36 C62 38, 68 34, 72 30 C71 38, 66 44, 58 44 Z" fill="${accent}" fill-opacity="0.32"/>
        <path d="M38 25 Q36 19 32 19 M38 25 Q40 19 44 19" fill="none" stroke="${accent2}" stroke-width="1.6" stroke-opacity="0.6"/>
      </pattern>`;
    case "clouds":
      return `
      <pattern id="${id}" width="88" height="72" patternUnits="userSpaceOnUse">
        <rect width="88" height="72" fill="${base}" />
        <path d="M24 44 H54 A8 8 0 0 0 54 29 A11 11 0 0 0 34 25 A9 9 0 0 0 24 44 Z" fill="${accent}" fill-opacity="0.20"/>
        <polygon points="70,18 72,23 77,23 73,26 74,31 70,28 66,31 67,26 63,23 68,23" fill="${accent2}" fill-opacity="0.48"/>
      </pattern>`;
    case "satin":
      return `
      <pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse">
        <rect width="36" height="36" fill="${base}" />
        <rect x="0" y="0" width="14" height="36" fill="${accent}" fill-opacity="0.11" />
        <line x1="14" y1="0" x2="14" y2="36" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1"/>
      </pattern>`;
    case "linen":
      return `
      <pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="${base}" />
        <line x1="0" y1="8" x2="24" y2="8" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1"/>
        <line x1="12" y1="0" x2="12" y2="24" stroke="${accent}" stroke-opacity="0.14" stroke-width="1"/>
      </pattern>`;
    case "twill":
    default:
      return `
      <pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="20" height="20" fill="${base}" />
        <line x1="0" y1="0" x2="0" y2="20" stroke="${accent}" stroke-opacity="0.16" stroke-width="3"/>
        <line x1="10" y1="0" x2="10" y2="20" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2"/>
      </pattern>`;
  }
}

function createStyledBedSvg(p) {
  const patId = `pat-${p.slug}-1`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    ${renderPatternDef(patId, p.motif, p.accent, p.accent2, p.sheetBase)}
    <linearGradient id="wall-${p.slug}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.bg}" />
      <stop offset="100%" stop-color="#EAE3D7" />
    </linearGradient>
    <linearGradient id="shade-${p.slug}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32" />
      <stop offset="100%" stop-color="#1F1D1A" stop-opacity="0.08" />
    </linearGradient>
    <filter id="shadow-${p.slug}" x="-10%" y="-10%" width="120%" height="125%">
      <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#1F1D1A" flood-opacity="0.12" />
    </filter>
  </defs>
  <rect width="800" height="800" fill="url(#wall-${p.slug})" />
  <!-- Warm sunlight beam -->
  <polygon points="0,0 420,0 640,800 0,800" fill="#FFFFFF" fill-opacity="0.26" />
  <!-- Minimalist Oak Headboard -->
  <rect x="115" y="185" width="570" height="175" rx="22" fill="#C9B193" />
  <rect x="128" y="198" width="544" height="150" rx="16" fill="#D7C2A6" />
  <!-- Pillows Back Row -->
  <g filter="url(#shadow-${p.slug})">
    <rect x="165" y="255" width="215" height="120" rx="28" fill="${p.sheetFold}" />
    <rect x="420" y="255" width="215" height="120" rx="28" fill="${p.sheetFold}" />
    <!-- Front Patterned Pillows -->
    <rect x="185" y="282" width="205" height="112" rx="26" fill="url(#${patId})" stroke="${p.accent}" stroke-opacity="0.22" stroke-width="1.5" />
    <rect x="410" y="282" width="205" height="112" rx="26" fill="url(#${patId})" stroke="${p.accent}" stroke-opacity="0.22" stroke-width="1.5" />
  </g>
  <!-- Bed Base & Draped Duvet / Sheet -->
  <g filter="url(#shadow-${p.slug})">
    <rect x="105" y="368" width="590" height="310" rx="34" fill="url(#${patId})" />
    <rect x="105" y="368" width="590" height="310" rx="34" fill="url(#shade-${p.slug})" />
    <!-- Top Folded Turn-down Collar -->
    <path d="M105 402 Q400 422 695 402 L695 368 Q400 356 105 368 Z" fill="${p.sheetFold}" />
    <line x1="120" y1="405" x2="680" y2="405" stroke="${p.accent}" stroke-opacity="0.25" stroke-dasharray="5 5" stroke-width="1.5" />
    <!-- Accent Throw Blanket at Foot -->
    <path d="M105 565 L695 565 L695 644 A34 34 0 0 1 661 678 L139 678 A34 34 0 0 1 105 644 Z" fill="${p.accent}" fill-opacity="0.82" />
  </g>
  <!-- Wooden Bed Legs -->
  <rect x="145" y="676" width="22" height="44" rx="6" fill="#9D8161" />
  <rect x="633" y="676" width="22" height="44" rx="6" fill="#9D8161" />
  <!-- Subtle Editorial Label -->
  <rect x="44" y="44" width="190" height="34" rx="17" fill="#FAF8F5" fill-opacity="0.88" />
  <text x="139" y="66" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#1F1D1A" letter-spacing="1.5">ADAREDI STUDIO</text>
</svg>`;
}

function createFoldedStackSvg(p) {
  const patId = `pat-${p.slug}-2`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    ${renderPatternDef(patId, p.motif, p.accent, p.accent2, p.sheetBase)}
    <filter id="stack-shadow-${p.slug}" x="-15%" y="-15%" width="130%" height="135%">
      <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#1F1D1A" flood-opacity="0.13" />
    </filter>
  </defs>
  <rect width="800" height="800" fill="${p.bg}" />
  <circle cx="400" cy="410" r="285" fill="#FFFFFF" fill-opacity="0.5" />
  <!-- 3-Layer Folded Textile Bundle -->
  <g filter="url(#stack-shadow-${p.slug})">
    <!-- Bottom Fold (Fitted/Flat Sheet) -->
    <rect x="170" y="470" width="460" height="115" rx="46" fill="url(#${patId})" stroke="${p.accent}" stroke-opacity="0.22" stroke-width="1.5" />
    <!-- Middle Fold (Complementary Sheet) -->
    <rect x="188" y="368" width="424" height="112" rx="44" fill="${p.sheetFold}" />
    <!-- Top Fold (Pillowcase Pair) -->
    <rect x="208" y="270" width="384" height="108" rx="42" fill="url(#${patId})" stroke="${p.accent}" stroke-opacity="0.22" stroke-width="1.5" />
    <!-- Cotton Twill Ribbon Wrap -->
    <rect x="364" y="266" width="72" height="323" rx="8" fill="#FAF8F5" fill-opacity="0.95" />
    <line x1="372" y1="266" x2="372" y2="589" stroke="${p.accent}" stroke-opacity="0.28" stroke-dasharray="4 4" />
    <line x1="428" y1="266" x2="428" y2="589" stroke="${p.accent}" stroke-opacity="0.28" stroke-dasharray="4 4" />
    <!-- Woven Brand Tag on Ribbon -->
    <rect x="345" y="395" width="110" height="62" rx="8" fill="#1F1D1A" />
    <text x="400" y="423" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#FAF8F5" letter-spacing="2">ADAREDI</text>
    <text x="400" y="442" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#D5C9B8" letter-spacing="1.2">PURE COTTON</text>
  </g>
  <text x="400" y="685" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#1F1D1A">${p.title}</text>
  <text x="400" y="714" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#6B655D" letter-spacing="1.5">${p.subtitle.toUpperCase()}</text>
</svg>`;
}

function createMacroSwatchSvg(p) {
  const patId = `pat-${p.slug}-3`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    ${renderPatternDef(patId, p.motif, p.accent, p.accent2, p.sheetBase)}
    <linearGradient id="drape-${p.slug}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.35" />
      <stop offset="35%" stop-color="#1F1D1A" stop-opacity="0.05" />
      <stop offset="70%" stop-color="#FFFFFF" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#1F1D1A" stop-opacity="0.09" />
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#${patId})" transform="scale(1.5)" />
  <rect width="800" height="800" fill="url(#drape-${p.slug})" />
  <!-- Stitched Hem Detail Corner -->
  <line x1="0" y1="670" x2="800" y2="670" stroke="${p.accent}" stroke-opacity="0.4" stroke-dasharray="8 6" stroke-width="2" />
  <rect x="48" y="56" width="215" height="66" rx="14" fill="#FAF8F5" fill-opacity="0.93" />
  <text x="70" y="85" font-family="sans-serif" font-size="11" fill="#6B655D" letter-spacing="1.8">FABRIC CLOSE-UP</text>
  <text x="70" y="107" font-family="Georgia, serif" font-size="17" fill="#1F1D1A">${p.subtitle}</text>
</svg>`;
}

function createCollectionSvg(slug, title, subtitle, bg, accent, accent2, motif) {
  const patId = `col-${slug}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620" width="900" height="620">
  <defs>
    ${renderPatternDef(patId, motif, accent, accent2, "#FAF8F5")}
  </defs>
  <rect width="900" height="620" fill="${bg}" />
  <circle cx="710" cy="310" r="250" fill="url(#${patId})" stroke="${accent}" stroke-opacity="0.22" stroke-width="2" />
  <circle cx="570" cy="410" r="145" fill="${accent}" fill-opacity="0.18" />
  <rect x="70" y="110" width="430" height="400" rx="28" fill="#FAF8F5" fill-opacity="0.88" />
  <text x="115" y="210" font-family="sans-serif" font-size="13" fill="${accent}" letter-spacing="2.5">ADAREDI COLLECTION</text>
  <text x="115" y="275" font-family="Georgia, serif" font-size="42" fill="#1F1D1A">${title}</text>
  <text x="115" y="325" font-family="sans-serif" font-size="17" fill="#6B655D">${subtitle}</text>
  <line x1="115" y1="375" x2="245" y2="375" stroke="${accent}" stroke-width="2.5" />
</svg>`;
}

function createHeroSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
  <defs>
    ${renderPatternDef("hero-ginkgo", "ginkgo", "#5F7161", "#C89D54", "#FAF7F0")}
    <linearGradient id="hero-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E8" />
      <stop offset="100%" stop-color="#E7DEC9" />
    </linearGradient>
    <filter id="hero-shadow" x="-10%" y="-10%" width="120%" height="125%">
      <feDropShadow dx="0" dy="22" stdDeviation="24" flood-color="#1F1D1A" flood-opacity="0.14" />
    </filter>
  </defs>
  <rect width="1200" height="900" fill="url(#hero-bg)" />
  <!-- Architectural Arch Window Light -->
  <path d="M740 120 A180 180 0 0 1 1100 120 L1100 660 L740 660 Z" fill="#FAF8F5" fill-opacity="0.65" />
  <polygon points="740,140 1100,200 720,900 220,900" fill="#FFFFFF" fill-opacity="0.25" />
  <!-- Sculpted Oak Bed Frame -->
  <rect x="150" y="250" width="840" height="230" rx="28" fill="#C9B090" />
  <rect x="170" y="270" width="800" height="190" rx="20" fill="#D9C4A8" />
  <!-- Layered Pillows -->
  <g filter="url(#hero-shadow)">
    <rect x="220" y="345" width="330" height="155" rx="36" fill="#E6EFE7" />
    <rect x="590" y="345" width="330" height="155" rx="36" fill="#E6EFE7" />
    <rect x="255" y="380" width="305" height="145" rx="34" fill="url(#hero-ginkgo)" stroke="#5F7161" stroke-opacity="0.22" />
    <rect x="580" y="380" width="305" height="145" rx="34" fill="url(#hero-ginkgo)" stroke="#5F7161" stroke-opacity="0.22" />
    <!-- Accent Terracotta Lumbar Cushion -->
    <rect x="455" y="425" width="230" height="105" rx="28" fill="#B56B4F" />
  </g>
  <!-- Main Plush Mattress & Draped Duvet -->
  <g filter="url(#hero-shadow)">
    <rect x="130" y="495" width="880" height="310" rx="44" fill="url(#hero-ginkgo)" />
    <path d="M130 540 Q570 566 1010 540 L1010 495 Q570 478 130 495 Z" fill="#FAF8F5" />
    <path d="M130 690 L1010 690 L1010 761 A44 44 0 0 1 966 805 L174 805 A44 44 0 0 1 130 761 Z" fill="#5F7161" />
  </g>
  <!-- Ceramic Vase & Botanical Stem on Side Table -->
  <rect x="1035" y="610" width="120" height="195" rx="14" fill="#C4A987" />
  <ellipse cx="1095" cy="570" rx="28" ry="44" fill="#FAF8F5" />
  <path d="M1095 530 Q1080 470 1050 445 M1095 530 Q1112 465 1138 440" stroke="#5F7161" stroke-width="3" fill="none" />
  <circle cx="1050" cy="445" r="12" fill="#5F7161" fill-opacity="0.7" />
  <circle cx="1138" cy="440" r="14" fill="#C89D54" fill-opacity="0.75" />
</svg>`;
}

async function main() {
  await fs.mkdir(path.join(PUBLIC_DIR, "hero"), { recursive: true });
  await fs.mkdir(path.join(PUBLIC_DIR, "collections"), { recursive: true });
  await fs.mkdir(path.join(PUBLIC_DIR, "products"), { recursive: true });

  await fs.writeFile(path.join(PUBLIC_DIR, "hero", "hero-bedding.svg"), createHeroSvg(), "utf8");

  const collections = [
    ["fully-cotton", "100% Fully Cotton", "100-inch extra-length pure cotton sets • Flat & Fitted", "#EEF2EC", "#4F6352", "#C89D54", "ginkgo"],
    ["twill-cotton", "Twill Cotton Collection", "Special discount price list • From Rs. 1,300", "#EFECE5", "#5F7161", "#9C8265", "twill"],
    ["botanical-nature", "Botanical & Nature", "Ginkgo leaves, pressed petals & sunlit meadows", "#EEF1EC", "#5F7161", "#C89D54", "ginkgo"],
    ["coastal-serene", "Coastal & Serene", "Breezy ocean weaves & timeless cottage plaids", "#EAF1F5", "#4A778B", "#C89B84", "waves"],
    ["playful-kids", "Playful & Nursery", "Gentle hypoallergenic cotton for little dreamers", "#F5EEE4", "#9E6B47", "#5B82A6", "bears"],
  ];

  for (const [slug, title, subtitle, bg, accent, accent2, motif] of collections) {
    await fs.writeFile(
      path.join(PUBLIC_DIR, "collections", `${slug}.svg`),
      createCollectionSvg(slug, title, subtitle, bg, accent, accent2, motif),
      "utf8"
    );
  }

  for (const p of PRODUCTS) {
    await fs.writeFile(path.join(PUBLIC_DIR, "products", `${p.slug}-1.svg`), createStyledBedSvg(p), "utf8");
    await fs.writeFile(path.join(PUBLIC_DIR, "products", `${p.slug}-2.svg`), createFoldedStackSvg(p), "utf8");
    await fs.writeFile(path.join(PUBLIC_DIR, "products", `${p.slug}-3.svg`), createMacroSwatchSvg(p), "utf8");
  }

  console.log(`Generated 1 hero, ${collections.length} collection banners, and ${PRODUCTS.length * 3} product SVGs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
