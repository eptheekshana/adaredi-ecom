import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { readStore } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const store = await readStore();
  const activeOrders = store.orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = store.orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed"
  ).length;

  const lowStockVariants = store.products.flatMap((p) =>
    p.variants
      .filter((v) => v.stock <= 5)
      .map((v) => ({
        productId: p.id,
        productName: p.name,
        slug: p.slug,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
      }))
  );

  return NextResponse.json({
    metrics: {
      totalRevenue,
      totalOrders: store.orders.length,
      pendingOrders,
      totalProducts: store.products.length,
      lowStockCount: lowStockVariants.length,
      totalInquiries: store.inquiries.length,
      subscribersCount: store.subscribers.length,
    },
    lowStockVariants,
    orders: [...store.orders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    products: store.products,
    inquiries: store.inquiries,
  });
}
