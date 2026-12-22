import { NextResponse } from "next/server";
import { readStore } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  const store = await readStore();
  const collections = store.collections.map((col) => ({
    ...col,
    productCount: store.products.filter(
      (p) => p.collectionSlug === col.slug || p.fabricTier === col.slug
    ).length,
  }));
  return NextResponse.json({ collections });
}
