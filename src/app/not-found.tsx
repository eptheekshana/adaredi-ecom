import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <span className="text-xs uppercase tracking-[0.24em] font-semibold text-sage-dark">
        404 • Page Not Found
      </span>
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
        This page seems tucked away.
      </h1>
      <p className="text-sm sm:text-base text-muted">
        We couldn&apos;t find the page you were looking for. Explore our pure
        cotton &amp; twill bedding catalog instead.
      </p>
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 rounded-full bg-ink text-cream px-7 py-3.5 text-sm font-semibold hover:bg-sage-dark transition"
      >
        Browse All Bedding
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
