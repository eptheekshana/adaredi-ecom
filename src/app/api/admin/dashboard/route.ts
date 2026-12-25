import { NextResponse } from "next/server";
import { isOrderInactive } from "@/lib/commerce";
import { getCurrentUser } from "@/server/auth";
import { readStore } from "@/server/db";
import type { OrderStatus, PaymentMethod } from "@/server/types";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const store = await readStore();

  const sortedOrders = [...store.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const activeOrders = sortedOrders.filter((o) => !isOrderInactive(o.status));
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const averageOrderValue =
    activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;

  const pendingOrders = sortedOrders.filter(
    (o) => o.status === "pending" || o.status === "confirmed"
  ).length;
  const deliveredOrders = sortedOrders.filter(
    (o) => o.status === "delivered"
  ).length;
  const failedOrders = sortedOrders.filter(
    (o) => o.status === "failed"
  ).length;
  const cancelledOrders = sortedOrders.filter(
    (o) => o.status === "cancelled"
  ).length;

  const ordersByStatus: Record<OrderStatus, number> = {
    pending: 0,
    confirmed: 0,
    packed: 0,
    shipped: 0,
    delivered: 0,
    failed: 0,
    cancelled: 0,
  };
  for (const o of sortedOrders) {
    ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
  }

  const paymentMap = new Map<
    PaymentMethod,
    { method: PaymentMethod; orders: number; revenue: number }
  >();
  for (const o of activeOrders) {
    const entry = paymentMap.get(o.paymentMethod) ?? {
      method: o.paymentMethod,
      orders: 0,
      revenue: 0,
    };
    entry.orders += 1;
    entry.revenue += o.total;
    paymentMap.set(o.paymentMethod, entry);
  }
  const revenueByPaymentMethod = Array.from(paymentMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  const productSales = new Map<
    string,
    {
      productId: string;
      productSlug: string;
      productName: string;
      unitsSold: number;
      revenue: number;
    }
  >();
  for (const o of activeOrders) {
    for (const item of o.items) {
      const existing = productSales.get(item.productId) ?? {
        productId: item.productId,
        productSlug: item.productSlug,
        productName: item.productName,
        unitsSold: 0,
        revenue: 0,
      };
      existing.unitsSold += item.quantity;
      existing.revenue += item.lineTotal;
      productSales.set(item.productId, existing);
    }
  }
  const topProducts = Array.from(productSales.values())
    .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
    .slice(0, 6);

  const lowStockVariants = store.products
    .flatMap((p) =>
      p.variants
        .filter((v) => v.stock <= 5)
        .map((v) => ({
          productId: p.id,
          productName: p.name,
          slug: p.slug,
          variantId: v.id,
          size: v.size,
          sheetStyle: v.sheetStyle,
          sku: v.sku,
          stock: v.stock,
          price: v.price,
        }))
    )
    .sort((a, b) => a.stock - b.stock);

  const outOfStockCount = lowStockVariants.filter((v) => v.stock === 0).length;

  const sortedInquiries = [...store.inquiries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const unreadInquiries = sortedInquiries.filter(
    (inq) => inq.status === "new"
  ).length;

  const sortedSubscribers = [...store.subscribers].sort(
    (a, b) =>
      new Date(b.subscribedAt).getTime() - new Date(a.subscribedAt).getTime()
  );

  const sortedReviews = [...store.reviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const customers = store.users.map((u) => {
    const emailLower = u.email.toLowerCase();
    const userOrders = activeOrders.filter(
      (o) =>
        o.userId === u.id || o.shippingAddress.email.toLowerCase() === emailLower
    );
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.createdAt,
      orderCount: userOrders.length,
      totalSpent: userOrders.reduce((sum, o) => sum + o.total, 0),
    };
  });

  return NextResponse.json({
    metrics: {
      totalRevenue,
      averageOrderValue,
      totalOrders: sortedOrders.length,
      pendingOrders,
      deliveredOrders,
      failedOrders,
      cancelledOrders,
      totalProducts: store.products.length,
      lowStockCount: lowStockVariants.length,
      outOfStockCount,
      totalInquiries: sortedInquiries.length,
      unreadInquiries,
      subscribersCount: sortedSubscribers.length,
      totalCustomers: customers.length,
      activePromosCount: store.promoCodes.filter((p) => p.active).length,
      totalReviews: sortedReviews.length,
    },
    analytics: {
      ordersByStatus,
      revenueByPaymentMethod,
      topProducts,
    },
    lowStockVariants,
    orders: sortedOrders,
    products: store.products,
    collections: store.collections,
    inquiries: sortedInquiries,
    promoCodes: store.promoCodes,
    subscribers: sortedSubscribers,
    customers,
    reviews: sortedReviews,
    settings: store.settings,
  });
}
