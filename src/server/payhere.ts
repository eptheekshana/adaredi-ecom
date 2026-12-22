import crypto from "crypto";
import type { Order } from "@/server/types";

export type PayHereEnv = "sandbox" | "live";

interface CachedOAuthToken {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedOAuthToken | null = null;

function md5Upper(input: string): string {
  return crypto.createHash("md5").update(input, "utf8").digest("hex").toUpperCase();
}

export function getPayHereConfig() {
  const env: PayHereEnv =
    process.env.PAYHERE_ENV?.toLowerCase() === "live" ? "live" : "sandbox";
  const baseHost =
    env === "live" ? "https://www.payhere.lk" : "https://sandbox.payhere.lk";

  const appId = (process.env.PAYHERE_APP_ID || "").trim();
  const appSecret = (process.env.PAYHERE_APP_SECRET || "").trim();
  const merchantId = (process.env.PAYHERE_MERCHANT_ID || "").trim();
  const merchantSecret = (process.env.PAYHERE_MERCHANT_SECRET || "").trim();

  return {
    env,
    checkoutUrl: `${baseHost}/pay/checkout`,
    oauthTokenUrl: `${baseHost}/merchant/v1/oauth/token`,
    retrievalBaseUrl: `${baseHost}/merchant/v1/payment/search`,
    hasOAuthCredentials: Boolean(appId && appSecret),
    hasMerchantCredentials: Boolean(merchantId && merchantSecret),
    // Internal server-only getters (never serialize these to client responses)
    _secrets: {
      appId,
      appSecret,
      merchantId,
      merchantSecret,
    },
  };
}

/**
 * Generates the official PayHere Checkout MD5 security hash strictly on the server:
 * MD5(merchant_id + order_id + amount_formatted + currency + MD5(merchant_secret).toUpperCase()).toUpperCase()
 */
export function generatePayHereCheckoutHash(params: {
  merchantId: string;
  orderId: string;
  amount: number;
  currency: string;
  merchantSecret: string;
}): string {
  const hashedSecret = md5Upper(params.merchantSecret);
  const amountFormatted = params.amount.toFixed(2);
  return md5Upper(
    `${params.merchantId}${params.orderId}${amountFormatted}${params.currency}${hashedSecret}`
  );
}

/**
 * Verifies the official PayHere IPN (notify_url) MD5 signature using constant-time comparison:
 * MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + MD5(merchant_secret).toUpperCase()).toUpperCase()
 */
export function verifyPayHereNotifySignature(params: {
  merchant_id: string;
  order_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
}): boolean {
  const { _secrets } = getPayHereConfig();
  if (!_secrets.merchantSecret || !params.md5sig) {
    return false;
  }

  const expected = md5Upper(
    `${params.merchant_id}${params.order_id}${params.payhere_amount}${params.payhere_currency}${params.status_code}${md5Upper(_secrets.merchantSecret)}`
  );

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.md5sig.trim().toUpperCase(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Server-to-server OAuth 2.0 Client Credentials token exchange using PAYHERE_APP_ID & PAYHERE_APP_SECRET.
 * Credentials are read strictly from server-side .env.local and never exposed to browsers.
 */
export async function getPayHereOAuthToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs) {
    return cachedToken.accessToken;
  }

  const cfg = getPayHereConfig();
  const { appId, appSecret } = cfg._secrets;
  if (!appId || !appSecret) {
    throw new Error("PayHere OAuth credentials are not configured on the server.");
  }

  const basicAuth = Buffer.from(`${appId}:${appSecret}`, "utf8").toString("base64");

  const res = await fetch(cfg.oauthTokenUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`PayHere OAuth token request failed (${res.status}).`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new Error("PayHere OAuth response did not include an access_token.");
  }

  const ttlMs = Math.max(60, (data.expires_in ?? 600) - 60) * 1000;
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + ttlMs,
  };
  return data.access_token;
}

export interface PayHerePaymentRecord {
  payment_id?: number | string;
  order_id?: string;
  status?: string;
  currency?: string;
  amount?: number;
  method?: string;
}

/**
 * Queries PayHere Retrieval API server-side for a specific orderNumber using the OAuth Bearer token.
 */
export async function retrievePayHerePaymentByOrder(
  orderNumber: string
): Promise<{
  found: boolean;
  paid: boolean;
  payment?: PayHerePaymentRecord;
}> {
  const cfg = getPayHereConfig();
  const token = await getPayHereOAuthToken();
  const url = `${cfg.retrievalBaseUrl}?order_id=${encodeURIComponent(orderNumber)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`PayHere Retrieval API failed (${res.status}).`);
  }

  const payload = (await res.json()) as {
    status?: number;
    data?: PayHerePaymentRecord[];
  };

  const records = Array.isArray(payload.data) ? payload.data : [];
  if (records.length === 0) {
    return { found: false, paid: false };
  }

  const latest = records[0];
  const paid =
    String(latest.status || "").toUpperCase() === "RECEIVED" ||
    String(latest.status || "") === "2";

  return {
    found: true,
    paid,
    payment: latest,
  };
}

/**
 * Builds the signed PayHere Hosted Checkout form fields for an order.
 * Only merchant_id + server-generated MD5 hash are returned; merchant_secret & app_secret stay on the server.
 */
export function buildPayHereCheckoutSession(order: Order, appOrigin: string) {
  const cfg = getPayHereConfig();
  const { merchantId, merchantSecret } = cfg._secrets;
  if (!merchantId || !merchantSecret) {
    return null;
  }

  const origin = appOrigin.replace(/\/$/, "");
  const nameParts = order.shippingAddress.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || "Customer";
  const lastName = nameParts.slice(1).join(" ") || "Adaredi";
  const itemSummary = order.items
    .map((i) => `${i.productName} (${i.size}) x${i.quantity}`)
    .join(", ")
    .slice(0, 240);

  const currency = "LKR";
  const amount = order.total.toFixed(2);
  const hash = generatePayHereCheckoutHash({
    merchantId,
    orderId: order.orderNumber,
    amount: order.total,
    currency,
    merchantSecret,
  });

  const emailQuery = encodeURIComponent(order.shippingAddress.email);

  return {
    actionUrl: cfg.checkoutUrl,
    env: cfg.env,
    fields: {
      merchant_id: merchantId,
      return_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&payhere=returned`,
      cancel_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&payhere=cancelled`,
      notify_url: `${origin}/api/payhere/notify`,
      order_id: order.orderNumber,
      items: itemSummary || `Adaredi Order ${order.orderNumber}`,
      currency,
      amount,
      first_name: firstName,
      last_name: lastName,
      email: order.shippingAddress.email,
      phone: order.shippingAddress.phone,
      address: order.shippingAddress.addressLine1,
      city: order.shippingAddress.city,
      country: "Sri Lanka",
      hash,
    },
  };
}
