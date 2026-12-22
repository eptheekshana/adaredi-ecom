import { NextResponse } from "next/server";
import { getDatabaseMode, readStore } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    status: "ok",
    brand: "Adaredi.com",
    database: getDatabaseMode(),
    products: store.products.length,
    collections: store.collections.length,
    orders: store.orders.length,
    timestamp: new Date().toISOString(),
  });
}
