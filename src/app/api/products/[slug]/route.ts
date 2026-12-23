import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";

export const runtime = "nodejs";

const UpdateProductSchema = z.object({
  name: z.string().min(3).optional(),
  subtitle: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  collectionSlug: z.string().min(2).optional(),
  fabricTier: z.enum(["fully-cotton", "twill-cotton"]).optional(),
  fabric: z.string().min(2).optional(),
  threadCount: z.number().int().min(100).max(1200).optional(),
  weave: z.string().min(2).optional(),
  colorName: z.string().min(2).optional(),
  colorHex: z.string().min(3).optional(),
  images: z.array(z.string().min(1)).min(1).optional(),
  whatsIncluded: z.array(z.string()).optional(),
  careInstructions: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  bestseller: z.boolean().optional(),
  badges: z.array(z.string()).optional(),
  setAllStock: z.number().int().min(0).optional(),
  variants: z
    .array(
      z.object({
        id: z.string().min(1),
        size: z.enum([
          "Single",
          "Double",
          "Queen",
          "King",
          "Super King",
          "Standard",
        ]),
        sheetStyle: z
          .enum(["Flat Set", "Fitted Set", "Each"])
          .optional()
          .default("Flat Set"),
        bedSize: z.string().optional(),
        sheetSize: z.string().optional(),
        sku: z.string().min(2),
        dimensions: z.string().min(3),
        price: z.number().positive(),
        compareAtPrice: z.number().positive().nullable().optional(),
        stock: z.number().int().min(0),
      })
    )
    .min(1)
    .optional(),
});

class ProductUpdateError extends Error {}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const store = await readStore();
  const product = store.products.find((p) => p.slug === slug);

  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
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
    const extras = store.products
      .filter(
        (p) =>
          p.id !== product.id && !related.some((rel) => rel.id === p.id)
      )
      .slice(0, 4 - related.length);
    related.push(...extras);
  }

  return NextResponse.json({ product, reviews, related });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { slug } = await context.params;

  try {
    const body = await req.json();
    const parsed = UpdateProductSchema.parse(body);

    const updated = await mutateStore((store) => {
      const idx = store.products.findIndex((p) => p.slug === slug);
      if (idx === -1) return null;

      const current = store.products[idx];

      if (
        parsed.collectionSlug &&
        !store.collections.some((c) => c.slug === parsed.collectionSlug)
      ) {
        throw new ProductUpdateError(
          `Unknown collection "${parsed.collectionSlug}".`
        );
      }

      let nextVariants = current.variants;
      if (parsed.variants) {
        const otherProductSkus = new Set(
          store.products
            .filter((p) => p.id !== current.id)
            .flatMap((p) => p.variants.map((v) => v.sku.toUpperCase()))
        );
        const seenInProduct = new Set<string>();

        nextVariants = parsed.variants.map((v) => {
          const sku = v.sku.trim().toUpperCase();
          if (otherProductSkus.has(sku) || seenInProduct.has(sku)) {
            throw new ProductUpdateError(`Duplicate SKU "${sku}". Each variant SKU must be unique.`);
          }
          seenInProduct.add(sku);
          const { compareAtPrice, ...rest } = v;
          return {
            ...rest,
            sku,
            ...(compareAtPrice !== null && compareAtPrice !== undefined
              ? { compareAtPrice }
              : {}),
          };
        });
      }

      if (parsed.setAllStock !== undefined) {
        nextVariants = nextVariants.map((v) => ({
          ...v,
          stock: parsed.setAllStock!,
        }));
      }

      const otherFields = { ...parsed };
      delete otherFields.variants;
      delete otherFields.setAllStock;
      store.products[idx] = {
        ...current,
        ...otherFields,
        variants: nextVariants,
      };
      return store.products[idx];
    });

    if (!updated) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }
    if (err instanceof ProductUpdateError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { slug } = await context.params;
  const removed = await mutateStore((store) => {
    const idx = store.products.findIndex((p) => p.slug === slug);
    if (idx === -1) return false;
    store.products.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, slug });
}
