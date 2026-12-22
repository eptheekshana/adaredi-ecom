import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readStore } from "@/server/db";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await readStore();
  const product = store.products.find((p) => p.slug === slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  return {
    title: product.name,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await readStore();
  const product = store.products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const reviews = store.reviews
    .filter((r) => r.productId === product.id || r.productSlug === product.slug)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const related = store.products
    .filter(
      (p) => p.id !== product.id && p.collectionSlug === product.collectionSlug
    )
    .slice(0, 4);

  if (related.length < 4) {
    const more = store.products
      .filter((p) => p.id !== product.id && !related.some((r) => r.id === p.id))
      .slice(0, 4 - related.length);
    related.push(...more);
  }

  return (
    <ProductDetailClient
      product={product}
      initialReviews={reviews}
      relatedProducts={related}
    />
  );
}
