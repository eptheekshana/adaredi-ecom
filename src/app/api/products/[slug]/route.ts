import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore, readStore } from "@/server/db";

export const runtime = "nodejs";

const UpdateProductSchema = z.object({
  name: z.string().min(3).optional(),
  subtitle: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  collectionSlug: z.string().optional(),
  fabric: z.string().optional(),
  threadCount: z.number().int().min(100).max(1200).optional(),
  colorName: z.string().optional(),
  featured: z.boolean().optional(),
  bestseller: z.boolean().optional(),
  badges: z.array(z.string()).optional(),
  variants: z
    .array(
      z.object({
        id: z.string(),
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
        sku: z.string(),
        dimensions: z.string(),
        price: z.number().positive(),
        compareAtPrice: z.number().positive().optional(),
        stock: z.number().int().min(0),
      })
    )
    .optional(),
});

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

      store.products[idx] = {
        ...store.products[idx],
        ...parsed,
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
