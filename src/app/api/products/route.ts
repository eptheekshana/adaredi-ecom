import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";
import { getMinPrice, getTotalStock } from "@/lib/commerce";
import type { BedSize, Product } from "@/server/types";

export const runtime = "nodejs";

const VariantInputSchema = z.object({
  id: z.string().optional(),
  size: z.enum(["Single", "Double", "Queen", "King", "Super King", "Standard"]),
  sheetStyle: z
    .enum(["Flat Set", "Fitted Set", "Each"])
    .optional()
    .default("Flat Set"),
  bedSize: z.string().optional(),
  sheetSize: z.string().optional(),
  sku: z.string().min(2),
  dimensions: z.string().min(3),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  stock: z.number().int().min(0),
});

const CreateProductSchema = z.object({
  name: z.string().min(3),
  slug: z.string().min(3).optional(),
  subtitle: z.string().min(3),
  description: z.string().min(10),
  collectionSlug: z.string().min(2),
  fabricTier: z
    .enum(["fully-cotton", "twill-cotton"])
    .optional()
    .default("twill-cotton"),
  fabric: z.string().min(2),
  threadCount: z.number().int().min(100).max(1200).default(300),
  weave: z.string().min(2).default("Twill Cotton"),
  colorName: z.string().min(2),
  colorHex: z.string().default("#5F7161"),
  images: z.array(z.string()).optional(),
  variants: z.array(VariantInputSchema).min(1),
  whatsIncluded: z.array(z.string()).default([
    "1 Bedsheet",
    "2 Matching Pillowcases",
  ]),
  careInstructions: z.array(z.string()).default([
    "Machine wash cold on gentle cycle",
    "Line dry in shade",
  ]),
  badges: z.array(z.string()).default(["New Arrival"]),
  featured: z.boolean().default(false),
  bestseller: z.boolean().default(false),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET(req: NextRequest) {
  const store = await readStore();
  const { searchParams } = new URL(req.url);

  const collection = searchParams.get("collection");
  const size = searchParams.get("size") as BedSize | null;
  const fabric = searchParams.get("fabric");
  const q = searchParams.get("q")?.trim().toLowerCase();
  const minPrice = Number(searchParams.get("minPrice") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const featured = searchParams.get("featured");
  const bestseller = searchParams.get("bestseller");
  const inStock = searchParams.get("inStock");
  const sort = searchParams.get("sort") || "featured";

  let items = [...store.products];

  if (collection && collection !== "all") {
    items = items.filter(
      (p) => p.collectionSlug === collection || p.fabricTier === collection
    );
  }
  if (size) {
    items = items.filter((p) =>
      p.variants.some((v) => v.size === size && v.stock > 0)
    );
  }
  if (fabric && fabric !== "all") {
    const fLower = fabric.toLowerCase();
    items = items.filter(
      (p) =>
        p.fabric.toLowerCase().includes(fLower) ||
        p.weave.toLowerCase().includes(fLower)
    );
  }
  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.colorName.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q)
    );
  }
  if (minPrice > 0) {
    items = items.filter((p) => getMinPrice(p) >= minPrice);
  }
  if (maxPrice > 0) {
    items = items.filter((p) => getMinPrice(p) <= maxPrice);
  }
  if (featured === "true") {
    items = items.filter((p) => p.featured);
  }
  if (bestseller === "true") {
    items = items.filter((p) => p.bestseller);
  }
  if (inStock === "true") {
    items = items.filter((p) => getTotalStock(p) > 0);
  }

  switch (sort) {
    case "price-asc":
      items.sort((a, b) => getMinPrice(a) - getMinPrice(b));
      break;
    case "price-desc":
      items.sort((a, b) => getMinPrice(b) - getMinPrice(a));
      break;
    case "rating":
      items.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case "newest":
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
    case "featured":
    default:
      items.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          Number(b.bestseller) - Number(a.bestseller) ||
          b.rating - a.rating
      );
      break;
  }

  return NextResponse.json({
    products: items,
    total: items.length,
  });
}

class ProductValidationError extends Error {}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = CreateProductSchema.parse(body);

    const created = await mutateStore((store) => {
      if (!store.collections.some((c) => c.slug === parsed.collectionSlug)) {
        throw new ProductValidationError(
          `Unknown collection "${parsed.collectionSlug}".`
        );
      }

      const existingSkus = new Set(
        store.products.flatMap((p) => p.variants.map((v) => v.sku.toUpperCase()))
      );
      const batchSkus = new Set<string>();

      const baseSlug = parsed.slug ? slugify(parsed.slug) : slugify(parsed.name);
      let finalSlug = baseSlug || `product-${Date.now()}`;
      let counter = 2;
      while (store.products.some((p) => p.slug === finalSlug)) {
        finalSlug = `${baseSlug}-${counter++}`;
      }

      const fallbackImages = [
        "/images/products/twill-studio/twill-1016.jpg",
        "/images/products/twill-studio/twill-1016-detail.jpg",
        "/images/products/twill-originals/twill-1016-orig.png",
      ];

      const cleanedImages = (parsed.images || [])
        .map((img) => img.trim())
        .filter(Boolean);

      const normalizedVariants = parsed.variants.map((v, i) => {
        let sku = v.sku.trim().toUpperCase();
        if (existingSkus.has(sku) || batchSkus.has(sku)) {
          let suffix = 2;
          while (
            existingSkus.has(`${sku}-${suffix}`) ||
            batchSkus.has(`${sku}-${suffix}`)
          ) {
            suffix++;
          }
          sku = `${sku}-${suffix}`;
        }
        batchSkus.add(sku);
        const sizeSlug = v.size.toLowerCase().replace(/\s+/g, "-");
        const styleSlug = v.sheetStyle.toLowerCase().replace(/\s+/g, "-");
        return {
          ...v,
          sku,
          id: v.id || `${finalSlug}-${sizeSlug}-${styleSlug}-${i}`,
        };
      });

      const newProduct: Product = {
        id: `prod-${Date.now()}`,
        slug: finalSlug,
        name: parsed.name.trim(),
        subtitle: parsed.subtitle.trim(),
        description: parsed.description.trim(),
        collectionSlug: parsed.collectionSlug,
        fabricTier:
          parsed.collectionSlug === "fully-cotton"
            ? "fully-cotton"
            : parsed.fabricTier,
        fabric: parsed.fabric.trim(),
        threadCount: parsed.threadCount,
        weave: parsed.weave.trim(),
        colorName: parsed.colorName.trim(),
        colorHex: parsed.colorHex.trim() || "#5F7161",
        images: cleanedImages.length > 0 ? cleanedImages : fallbackImages,
        variants: normalizedVariants,
        whatsIncluded: parsed.whatsIncluded,
        careInstructions: parsed.careInstructions,
        badges: parsed.badges,
        featured: parsed.featured,
        bestseller: parsed.bestseller,
        rating: 5.0,
        reviewCount: 0,
        createdAt: new Date().toISOString(),
      };

      store.products.unshift(newProduct);
      return newProduct;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid product payload." },
        { status: 400 }
      );
    }
    if (err instanceof ProductValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}
