import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { mutateStore } from "@/server/db";

export const runtime = "nodejs";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const removed = await mutateStore((store) => {
    const idx = store.reviews.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const [deleted] = store.reviews.splice(idx, 1);

    // Recalculate product rating & review count
    const product = store.products.find(
      (p) => p.id === deleted.productId || p.slug === deleted.productSlug
    );
    if (product) {
      const remaining = store.reviews.filter((r) => r.productId === product.id);
      product.reviewCount = remaining.length;
      if (remaining.length > 0) {
        const sum = remaining.reduce((acc, r) => acc + r.rating, 0);
        product.rating = Number((sum / remaining.length).toFixed(1));
      } else {
        product.rating = 5.0;
      }
    }
    return deleted;
  });

  if (!removed) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
