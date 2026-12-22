import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { readStore } from "@/server/db";
import { ProductCard } from "@/components/product/ProductCard";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await readStore();
  const collection = store.collections.find((c) => c.slug === slug);

  if (!collection) {
    notFound();
  }

  const products = store.products.filter(
    (p) =>
      p.collectionSlug === collection.slug || p.fabricTier === collection.slug
  );

  return (
    <div>
      {/* Editorial Collection Header */}
      <section className="bg-oat border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-muted hover:text-ink"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Collections
            </Link>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
              {collection.name}
            </h1>
            <p className="text-base sm:text-lg text-sage-dark font-medium">
              {collection.subtitle}
            </p>
            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-2xl">
              {collection.description}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-sand shadow-card bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={collection.image}
                alt={collection.name}
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Collection Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex items-center justify-between mb-8">
          <p className="text-sm text-muted">
            Showing <strong className="text-ink">{products.length}</strong>{" "}
            designs in {collection.name}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
