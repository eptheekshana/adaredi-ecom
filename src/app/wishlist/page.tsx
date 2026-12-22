"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product } from "@/server/types";

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const data = (await res.json()) as { products: Product[] };
          setProducts(data.products);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="mb-10">
        <span className="text-xs uppercase tracking-[0.22em] font-semibold text-terracotta-dark">
          Your Saved Favorites
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink mt-1">
          Bedding Wishlist
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-muted py-12">Loading saved bedding...</p>
      ) : savedProducts.length === 0 ? (
        <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-oat mx-auto flex items-center justify-center text-terracotta">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-3xl text-ink">
            No saved bedding sets yet
          </h2>
          <p className="text-sm text-muted">
            Tap the heart icon on any Adaredi bedsheet set to save it here for
            your next bedroom refresh.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-ink text-cream px-7 py-3.5 text-sm font-semibold hover:bg-sage-dark transition"
          >
            Explore Catalog
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
