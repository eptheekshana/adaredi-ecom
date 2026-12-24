"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { KokoLogo, MintpayLogo } from "@/components/payments/PaymentLogos";

const NAV_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/collections/fully-cotton", label: "100% Cotton" },
  { href: "/collections/twill-cotton", label: "Twill Cotton" },
  { href: "/collections/botanical-nature", label: "Botanical" },
  { href: "/size-guide", label: "Size & Pricing" },
  { href: "/track-order", label: "Track Order" },
];

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { itemCount, wishlistIds, openCart, openSearch, user } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openSearch]);

  // FOA-style transparent header over full-bleed hero on homepage top
  const isTransparent = isHome && !scrolled && !hovered && !mobileOpen;

  return (
    <header
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`sticky top-0 z-40 ${isHome ? "-mb-16 sm:-mb-[70px]" : ""}`}
    >
      {/* Festive Christmas Top Ribbon */}
      <div className="bg-gradient-to-r from-[#133826] via-[#881327] to-[#133826] text-amber-50 text-[11px] font-medium py-2 px-4 border-b border-amber-300/25">
        <div className="max-w-7xl mx-auto flex items-center justify-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span aria-hidden="true">🎄</span>
            <span>
              <strong className="text-amber-300">Christmas Offer:</strong>{" "}
              <strong className="text-white">Rs. 100 Off</strong> All Twill
              Cotton Sets (From{" "}
              <strong className="text-white">Rs. 1,300</strong>) • 100% Cotton
              from <strong className="text-white">Rs. 1,900</strong>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-2.5 text-amber-100/90">
            <span className="inline-flex items-center gap-1.5">
              <MintpayLogo size="xs" variant="card" />
              <KokoLogo size="xs" variant="card" />
              <span className="font-semibold text-white">3 × 0%</span>
            </span>
            <span className="text-white/30">|</span>
            <span className="text-amber-200 font-semibold">
              Islandwide Delivery from Rs. 420
            </span>
          </div>
        </div>
      </div>

      {/* Main Sticky Header (Transparent over Hero -> Solid White on Scroll/Hover like FOA Clothing) */}
      <div
        className={`transition-colors duration-300 ${
          isTransparent
            ? "bg-transparent border-b border-white/20 text-white"
            : "bg-white/95 backdrop-blur-xl border-b border-zinc-200/80 text-zinc-950 shadow-[0_6px_24px_rgba(0,0,0,0.04)]"
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-16 sm:h-[70px] flex items-center justify-between gap-4">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`lg:hidden p-2 -ml-2 rounded-lg transition ${
              isTransparent
                ? "text-white hover:bg-white/15"
                : "text-zinc-900 hover:bg-zinc-100"
            }`}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Brand Text */}
          <Link href="/" className="flex items-center group shrink-0">
            <span
              className={`text-xl sm:text-2xl font-extrabold tracking-tight leading-none transition-colors ${
                isTransparent ? "text-white" : "text-zinc-950"
              }`}
            >
              adaredi.com
            </span>
          </Link>

          {/* FOA-Style Clean Minimalist Uppercase Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs font-semibold uppercase tracking-[0.12em] py-1 border-b transition-colors ${
                    isTransparent
                      ? active
                        ? "text-white border-white"
                        : "text-white/85 border-transparent hover:text-white hover:border-white/70"
                      : active
                        ? "text-zinc-950 border-zinc-950"
                        : "text-zinc-600 border-transparent hover:text-zinc-950"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={openSearch}
              className={`p-2 rounded-full transition ${
                isTransparent
                  ? "text-white hover:bg-white/15"
                  : "text-zinc-800 hover:bg-zinc-100"
              }`}
              aria-label="Search bedding"
              title="Search (⌘K)"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/wishlist"
              className={`relative p-2 rounded-full transition ${
                isTransparent
                  ? "text-white hover:bg-white/15"
                  : "text-zinc-800 hover:bg-zinc-100"
              }`}
              aria-label="Wishlist"
              title="Saved Items"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className={`hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  isTransparent
                    ? "bg-white/15 text-white border-white/30 hover:bg-white hover:text-zinc-950"
                    : "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-900 hover:text-white"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}

            <Link
              href={user ? "/account" : "/login"}
              className={`p-2 rounded-full transition flex items-center gap-1.5 ${
                isTransparent
                  ? "text-white hover:bg-white/15"
                  : "text-zinc-800 hover:bg-zinc-100"
              }`}
              aria-label="Account"
              title={user ? user.name : "Sign In"}
            >
              <User className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={openCart}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider border transition ${
                isTransparent
                  ? "border-white text-white hover:bg-white hover:text-zinc-950"
                  : "border-zinc-950 bg-zinc-950 text-white hover:bg-emerald-900 hover:border-emerald-900"
              }`}
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{itemCount}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white text-zinc-950 border-b border-zinc-200 shadow-2xl">
          <div className="px-4 py-5 space-y-1.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-900 hover:bg-zinc-100 transition"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="w-4 h-4 text-zinc-400" />
              </Link>
            ))}
            <div className="pt-4 mt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3 px-4">
              <div className="flex gap-4 text-xs font-medium text-zinc-500">
                <Link href="/about" onClick={() => setMobileOpen(false)}>
                  Our Story
                </Link>
                <Link href="/contact" onClick={() => setMobileOpen(false)}>
                  Contact
                </Link>
              </div>
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Store Admin
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
