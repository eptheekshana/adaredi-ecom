import { NextResponse } from "next/server";
import {
  normalizeEnabledPaymentMethods,
  normalizePaymentMethodOrder,
} from "@/lib/commerce";
import { readStore } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore();
  const paymentMethodOrder = normalizePaymentMethodOrder(
    store.settings?.paymentMethodOrder
  );
  const enabledPaymentMethods = normalizeEnabledPaymentMethods(
    store.settings?.enabledPaymentMethods,
    paymentMethodOrder
  );
  return NextResponse.json({
    enabledPaymentMethods,
    paymentMethodOrder,
  });
}
