import { NextResponse } from "next/server";
import { normalizeEnabledPaymentMethods } from "@/lib/commerce";
import { readStore } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    enabledPaymentMethods: normalizeEnabledPaymentMethods(
      store.settings?.enabledPaymentMethods
    ),
  });
}
