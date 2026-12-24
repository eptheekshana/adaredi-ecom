import crypto from "crypto";
import type { Order } from "@/server/types";

export type MintpayEnv = "sandbox" | "live";

export function getMintpayConfig() {
  const env: MintpayEnv =
    process.env.MINTPAY_ENV?.toLowerCase() === "sandbox" ? "sandbox" : "live";
  const baseHost =
    env === "live" ? "https://app.mintpay.lk" : "https://stage.mintpay.lk";

  const apiKey = (process.env.MINTPAY_API_KEY || "").trim();
  const merchantId = (process.env.MINTPAY_MERCHANT_ID || "").trim();

  return {
    env,
    baseHost,
    createOrderUrl: `${baseHost}/user-order/api/`,
    loginUrl: `${baseHost}/user-order/login/`,
    statusUrl: (purchaseId: string) =>
      `${baseHost}/user-order/api/${encodeURIComponent(purchaseId)}/`,
    hasApiKey: Boolean(apiKey),
    hasMerchantId: Boolean(merchantId),
    ready: Boolean(apiKey && merchantId),
    _secrets: {
      apiKey,
      merchantId,
    },
  };
}

function formatMintpayDate(iso: string): string {
  const d = new Date(iso);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Mintpay's live API validates `customer_id` as max 10 characters AND crashes
 * with HTTP 500 if it contains non-digit characters (it casts to int server-side).
 * Derive a deterministic numeric ID (1–9 digits, never starting with 0).
 */
function toMintpayCustomerId(rawId: string): string {
  const normalized = (rawId || "").trim().toLowerCase();
  if (/^[1-9]\d{0,9}$/.test(normalized)) {
    return normalized;
  }
  const hash = crypto.createHash("sha256").update(normalized || "guest").digest();
  const num = (hash.readUInt32BE(0) % 899_999_999) + 100_000_000;
  return String(num);
}

export async function createMintpayPurchase(params: {
  order: Order;
  appOrigin: string;
  clientIp: string;
}): Promise<
  | {
      mode: "hosted";
      env: MintpayEnv;
      purchaseId: string;
      loginUrl: string;
    }
  | {
      mode: "pending_merchant_id";
      env: MintpayEnv;
      hasApiKey: boolean;
      message: string;
    }
> {
  const cfg = getMintpayConfig();
  if (!cfg._secrets.apiKey) {
    throw new Error("MINTPAY_API_KEY is not configured on the server.");
  }

  if (!cfg._secrets.merchantId) {
    return {
      mode: "pending_merchant_id",
      env: cfg.env,
      hasApiKey: true,
      message:
        "Mintpay API key is configured. Add MINTPAY_MERCHANT_ID in .env.local to enable live Mintpay hosted checkout redirect.",
    };
  }

  const origin = params.appOrigin.replace(/\/$/, "");
  const { order } = params;
  const addr = order.shippingAddress;
  const emailQuery = encodeURIComponent(addr.email);

  const payload = {
    merchant_id: cfg._secrets.merchantId,
    order_id: order.orderNumber,
    total_price: Number(order.total.toFixed(2)),
    discount: Number(order.discountAmount.toFixed(2)),
    customer_email: addr.email,
    customer_telephone: addr.phone,
    customer_id: toMintpayCustomerId(order.userId || addr.email),
    ip: params.clientIp || "127.0.0.1",
    x_forwarded_for: params.clientIp || "127.0.0.1",
    delivery_street: [addr.addressLine1, addr.addressLine2]
      .filter(Boolean)
      .join(", "),
    delivery_region: `${addr.city}, ${addr.district}`,
    delivery_postcode: addr.postalCode || "11850",
    cart_created_date: formatMintpayDate(order.createdAt),
    cart_updated_date: formatMintpayDate(order.updatedAt),
    success_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&mintpay=success`,
    fail_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&mintpay=failed`,
    products: [
      ...order.items.map((item) => ({
        name: `${item.productName} (${item.size})`,
        product_id: item.sku,
        sku: item.sku,
        quantity: item.quantity,
        unit_price: Number(item.unitPrice.toFixed(2)),
        discount: 0,
        created_date: formatMintpayDate(order.createdAt),
        updated_date: formatMintpayDate(order.updatedAt),
      })),
      ...(order.shippingFee > 0
        ? [
            {
              name: "Delivery Charge",
              product_id: "DELIVERY",
              sku: "DELIVERY",
              quantity: 1,
              unit_price: Number(order.shippingFee.toFixed(2)),
              discount: 0,
              created_date: formatMintpayDate(order.createdAt),
              updated_date: formatMintpayDate(order.updatedAt),
            },
          ]
        : []),
    ],
  };

  const res = await fetch(cfg.createOrderUrl, {
    method: "POST",
    headers: {
      Authorization: `Token ${cfg._secrets.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    data?: string | number;
    errors?: Record<string, unknown>;
  };

  if (!res.ok || !data.data) {
    const details =
      data.errors && typeof data.errors === "object"
        ? Object.entries(data.errors)
            .map(([field, val]) => `${field}: ${Array.isArray(val) ? val.join(", ") : String(val)}`)
            .join(" | ")
        : "";
    throw new Error(
      [data.message || `Mintpay purchase creation failed (${res.status}).`, details]
        .filter(Boolean)
        .join(" — ")
    );
  }

  return {
    mode: "hosted",
    env: cfg.env,
    purchaseId: String(data.data),
    loginUrl: cfg.loginUrl,
  };
}

export async function checkMintpayPurchaseStatus(purchaseId: string): Promise<{
  approved: boolean;
  rawStatus: string;
}> {
  const cfg = getMintpayConfig();
  if (!cfg._secrets.apiKey) {
    throw new Error("MINTPAY_API_KEY is not configured on the server.");
  }

  const res = await fetch(cfg.statusUrl(purchaseId), {
    method: "GET",
    headers: {
      Authorization: `Token ${cfg._secrets.apiKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Mintpay status lookup failed (${res.status}).`);
  }

  const data = (await res.json().catch(() => ({}))) as {
    data?: { status?: string } | string;
    status?: string;
  };

  const rawStatus =
    typeof data.data === "object" && data.data?.status
      ? String(data.data.status)
      : String(data.status || "");

  return {
    approved: rawStatus.toLowerCase() === "approved",
    rawStatus,
  };
}
