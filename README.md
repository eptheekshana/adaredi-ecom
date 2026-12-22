# Adaredi.com — Bedding & Home Textiles E-Commerce Platform

Full-stack TypeScript e-commerce web application for **[adaredi.com](https://adaredi.com)** (*ඇඳ රෙදි*), built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS**, and a **Node.js** REST API & atomic persistent data store.

## Key Features

- **Curated Bedding Storefront**:
  - Brand identity (`a.` • *"Sleep better, dream bigger."* • `adaredi.com`).
  - **100% Fully Cotton Collection** (`100"` extra-length sheets: Flat Set `Rs. 1,900`–`Rs. 2,900`, Fitted Set `Rs. 2,300`–`Rs. 3,300`) and **Twill Cotton Collection — Special Discount Price List** (`90"` sheets: Flat Set `Rs. 1,300`–`Rs. 1,950`, Fitted Set `Rs. 1,800`–`Rs. 2,350`), plus **Extra Matching Pillow Cases (`Rs. 220` Each)**.
  - All **5 Official Sri Lankan Bed Sizes**: `Single (6×3 ft)`, `Double (6×4 ft)`, `Queen (6×5 ft)`, `King (6×6 ft)`, and `Super King (6×7 ft)` — every set includes **1 Bedsheet & 2 Pillow Cases**.
  - 3 bespoke high-craft SVG views per product (*Styled Bed View*, *Folded Bundle*, *Fabric Close-Up Swatch*) plus the 4 official Adaredi reference size/price charts on `/size-guide`.
  - Instant modal search, filterable/sortable shop catalog (collection, mattress size, fabric/weave, starting price, stock, bestsellers), and persistent Wishlist.
- **Interactive Product Detail Pages**:
  - Live size variant selector (`Single`, `Double`, `Queen`, `King`) updating price, SKU, dimensions, and stock.
  - Sri Lankan mattress & bedsheet size guide modal, care specs, and live customer review submission (`POST /api/products/[slug]/reviews`).
- **Cart, Promo Codes & Sri Lanka Checkout**:
  - Slide-over bag drawer with free-shipping progress bar (`Rs. 5,000` threshold) + full `/cart` page with district delivery estimator.
  - Automatic `Rs. 100` Special Discount built directly into all Twill Cotton bedsheet sets (no coupon codes needed).
  - Checkout across all **25 Sri Lankan districts** supporting **Cash on Delivery (COD)**, **Direct Bank Transfer**, and **Card Payment**, with real-time stock validation and decrement.
- **Order Tracking, Customer Accounts & Store Admin**:
  - `/track-order` 5-stage parcel tracker by Order Number (`ADR-YYYYMMDD-XXXX`) + checkout email.
  - Node.js `crypto` PBKDF2 password hashing & HMAC-SHA256 signed `HttpOnly` cookie sessions (`/login`, `/register`, `/account`).
  - `/admin` dashboard for KPI revenue analytics, order status updates, catalog CRUD (create/update/delete bedding sets), and customer inquiry management.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Regenerate SVG textile artwork in public/images/
npm run generate-images

# 3. Run development server on http://localhost:3000
npm run dev
```

## Production Build & Automated Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # Next.js ESLint check
npm run build       # Production Next.js + Node.js build
npm run verify      # End-to-end SSR + REST API verification suite
```

## Demo Credentials & Promo Codes

| Role | Email | Password |
| --- | --- | --- |
| **Store Admin** | `admin@adaredi.com` | `Admin@123` |
| **Demo Customer** | `customer@adaredi.com` | `Customer@123` |

- **Sample Trackable Order**: `ADR-20261122-1002` with email `tharindu@example.lk`
- **Twill Cotton Discount**: Automatic `Rs. 100` off every Twill Cotton bedsheet set (Single Flat `Rs. 1,400` → `Rs. 1,300` up to Super King Fitted `Rs. 2,450` → `Rs. 2,350`).

## Docker Deployment

```bash
docker compose up --build -d
```
