"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  KokoLogo,
  MastercardLogo,
  MintpayLogo,
  VisaLogo,
} from "@/components/payments/PaymentLogos";

export function Footer() {
  const { showToast } = useStore();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not subscribe.", "error");
      } else {
        showToast(data.message || "Subscribed to Adaredi!");
        setEmail("");
      }
    } catch {
      showToast("Network error while subscribing.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-zinc-950 text-zinc-200 mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        {/* Festive Holiday Bento Newsletter Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#133223] via-zinc-900 to-[#5C1220] border border-amber-300/20 p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 mb-16">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              🎄 Season&apos;s Greetings • Adaredi Journal
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Be the first to see new holiday &amp; botanical prints.
            </h3>
            <p className="text-zinc-300 text-sm">
              Enjoy <strong className="text-amber-300">Rs. 100 Off</strong>{" "}
              across our entire Twill Cotton Collection, automatically applied
              with no coupon needed.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5 min-w-0 sm:min-w-[400px]"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.lk"
              className="flex-1 rounded-full bg-zinc-950 border border-white/15 px-5 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-white text-zinc-950 font-bold text-sm px-7 py-3 hover:bg-emerald-400 hover:text-zinc-950 transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
            >
              <span>{submitting ? "Joining..." : "Subscribe"}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <span className="text-2xl font-extrabold tracking-tight text-white block leading-none">
                adaredi.com
              </span>
            </Link>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-sm">
              Modern tropical bedding crafted in 100% Fully Cotton (100&quot;
              length) and Twill Cotton (90&quot; length). Flat &amp; 360° Fitted
              sets from Single (6×3 ft) to Super King (6×7 ft), each including 1
              Bedsheet &amp; 2 Pillow Cases.
            </p>
            <div className="space-y-2 pt-1 text-xs text-zinc-400">
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kadawatha, Sri Lanka</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>078 95 45 620 (WhatsApp)</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>info@adaredi.com</span>
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Shop Bedding
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link href="/shop" className="hover:text-white transition">
                  All Bedding Sets
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/fully-cotton"
                  className="hover:text-white transition"
                >
                  100% Fully Cotton
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/twill-cotton"
                  className="hover:text-white transition"
                >
                  Twill Cotton (Discount)
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/botanical-nature"
                  className="hover:text-white transition"
                >
                  Botanical &amp; Floral
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/playful-kids"
                  className="hover:text-white transition"
                >
                  Kids &amp; Nursery
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Guides &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link
                  href="/size-guide"
                  className="hover:text-white transition"
                >
                  Official Size &amp; Price List
                </Link>
              </li>
              <li>
                <Link
                  href="/track-order"
                  className="hover:text-white transition"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-and-conditions"
                  className="hover:text-white transition"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  About Adaredi
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link href="/login" className="hover:text-white transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-white transition">
                  Order History
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>
              © {new Date().getFullYear()} Adaredi.com, Crafted for Sri Lanka.{" "}
            </p>
            <div className="flex items-center gap-3 text-zinc-400">
              <Link href="/contact" className="hover:text-white transition">
                Contact Us
              </Link>
              <Link href="/privacy-policy" className="hover:text-white transition">
                Privacy Policy
              </Link>
              <Link
                href="/terms-and-conditions"
                className="hover:text-white transition"
              >
                Terms &amp; Conditions
              </Link>
            </div>
            <p className="w-full pt-2 text-zinc-500">
              Designed and Developed by{" "}
              <a
                href="https://encrypz.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-300 hover:text-white font-semibold underline underline-offset-2 transition"
              >
                Encrypz
              </a>
            </p>
          </div>
          <div className="flex flex-col items-center sm:items-end gap-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
              <VisaLogo />
              <MastercardLogo />
              <MintpayLogo size="sm" variant="card" />
              <KokoLogo size="sm" variant="card" />
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
              <span className="px-3 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-300">
                Cash on Delivery
              </span>
              <span className="px-3 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-300">
                CEFTS Bank Transfer
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
