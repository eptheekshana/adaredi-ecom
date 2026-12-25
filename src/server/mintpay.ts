import type { Order } from "@/server/types";

export type MintpayEnv = "sandbox" | "live";

export function getMintpayConfig() {
  const rawEnv = (process.env.MINTPAY_ENV || "").trim().toLowerCase();
  const testFlag = (process.env.MINTPAY_TEST_MODE || "").trim().toLowerCase();
  const env: MintpayEnv =
    rawEnv === "sandbox" || rawEnv === "test" || testFlag === "true" || testFlag === "1"
      ? "sandbox"
      : "live";

  const baseHost =
    env === "live" ? "https://app.mintpay.lk" : "https://stage.mintpay.lk";

  const apiKey = (
    process.env.MINTPAY_MERCHANT_SECRET ||
    process.env.MINTPAY_API_KEY ||
    ""
  ).trim();
  const merchantId = (process.env.MINTPAY_MERCHANT_ID || "").trim();

  return {
    env,
    baseHost,
    createOrderUrl: `${baseHost}/api/v2/purchase/merchant-gateway/`,
    statusPurchaseUrl: `${baseHost}/api/v2/purchase/merchant-gateway/status-purchase/`,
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
 * Extracts the purchase identifier from a Mintpay v2 create response in the
 * base64url format expected by `status-purchase` (`uid`, or base64url-encoded `id`).
 */
function extractPurchaseId(data: Record<string, unknown>): string {
  if (
    (typeof data.uid === "string" || typeof data.uid === "number") &&
    String(data.uid).trim() !== ""
  ) {
    return String(data.uid).trim();
  }
  if (
    (typeof data.id === "string" || typeof data.id === "number") &&
    String(data.id).trim() !== ""
  ) {
    return Buffer.from(String(data.id).trim(), "utf8").toString("base64url");
  }
  return "";
}

/**
 * Guards the API-supplied `checkout_link` against open redirects by verifying
 * that the target hostname belongs to `mintpay.lk` or `*.mintpay.lk`.
 */
function isMintpayHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "mintpay.lk" || host.endsWith(".mintpay.lk");
  } catch {
    return false;
  }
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
      checkoutUrl: string;
    }
  | {
      mode: "pending_credentials";
      env: MintpayEnv;
      hasApiKey: boolean;
      hasMerchantId: boolean;
      message: string;
    }
> {
  const cfg = getMintpayConfig();
  if (!cfg._secrets.apiKey || !cfg._secrets.merchantId) {
    const missing: string[] = [];
    if (!cfg._secrets.merchantId) missing.push("MINTPAY_MERCHANT_ID");
    if (!cfg._secrets.apiKey) missing.push("MINTPAY_API_KEY (or MINTPAY_MERCHANT_SECRET)");
    return {
      mode: "pending_credentials",
      env: cfg.env,
      hasApiKey: cfg.hasApiKey,
      hasMerchantId: cfg.hasMerchantId,
      message: `Mintpay is not configured on the server yet. Please set ${missing.join(" and ")} in your environment (.env.local).`,
    };
  }

  const origin = params.appOrigin.replace(/\/$/, "");
  const { order } = params;
  const addr = order.shippingAddress;
  const emailQuery = encodeURIComponent(addr.email);
  const createdStr = formatMintpayDate(order.createdAt);
  const updatedStr = formatMintpayDate(order.updatedAt);
  const safeIp = params.clientIp || "127.0.0.1";

  // Official Mintpay API v2.0 payload (`POST /api/v2/purchase/merchant-gateway/`)
  const payload = {
    merchant_id: cfg._secrets.merchantId,
    order_id: order.orderNumber,
    total_price: Number(order.total.toFixed(2)),
    channel: "ONL",
    checkout_option: "WEB",
    customer_email: addr.email || "customer@adaredi.com",
    customer_telephone: addr.phone || "0771234567",
    ip: safeIp,
    x_forwarded_for: safeIp,
    delivery_street: [addr.addressLine1, addr.addressLine2]
      .filter(Boolean)
      .join(" ")
      .trim(),
    delivery_region: addr.city || addr.district,
    delivery_postcode: addr.postalCode || "11850",
    cart_created_date: createdStr,
    cart_updated_date: updatedStr,
    success_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&mintpay=success`,
    fail_url: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&mintpay=failed`,
    products: [
      ...order.items.map((item) => ({
        name: `${item.productName} (${item.size})`,
        product_id: String(item.productId || item.sku),
        sku: String(item.sku),
        quantity: String(item.quantity),
        unit_price: item.unitPrice.toFixed(4),
        created_date: createdStr,
        updated_date: updatedStr,
      })),
      ...(order.shippingFee > 0
        ? [
            {
              name: "Delivery Charge",
              product_id: "DELIVERY",
              sku: "DELIVERY",
              quantity: "1",
              unit_price: order.shippingFee.toFixed(4),
              created_date: createdStr,
              updated_date: updatedStr,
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
      "User-Agent": `Adaredi-Mintpay/2.0; ${origin}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    data?: Record<string, unknown>;
    errors?: Record<string, unknown>;
  };

  const responseData =
    body.data && typeof body.data === "object" ? body.data : {};
  const purchaseId = extractPurchaseId(responseData);
  const rawLink =
    typeof responseData.checkout_link === "string"
      ? responseData.checkout_link.trim()
      : "";
  const checkoutUrl = rawLink && isMintpayHost(rawLink) ? rawLink : "";

  if (!res.ok || !purchaseId || !checkoutUrl) {
    const details =
      body.errors && typeof body.errors === "object"
        ? Object.entries(body.errors)
            .map(
              ([field, val]) =>
                `${field}: ${Array.isArray(val) ? val.join(", ") : String(val)}`
            )
            .join(" | ")
        : "";
    throw new Error(
      [
        body.message || `Mintpay session creation failed (HTTP ${res.status}).`,
        details,
      ]
        .filter(Boolean)
        .join(" - ")
    );
  }

  return {
    mode: "hosted",
    env: cfg.env,
    purchaseId,
    checkoutUrl,
  };
}

/**
 * Verifies purchase settlement server-to-server via Mintpay API v2.0 `status-purchase`.
 * Note: Mintpay reports still-pending sessions as "Rejected" as well, so only
 * `"Approved"` is a terminal confirmation signal.
 */
export async function checkMintpayPurchaseStatus(purchaseId: string): Promise<{
  approved: boolean;
  rawStatus: string;
  amount: number | null;
}> {
  const cfg = getMintpayConfig();
  if (!cfg._secrets.apiKey || !cfg._secrets.merchantId) {
    throw new Error("Mintpay credentials are not configured on the server.");
  }

  const url = `${cfg.statusPurchaseUrl}?merchant_id=${encodeURIComponent(
    cfg._secrets.merchantId
  )}&purchase_id=${encodeURIComponent(purchaseId)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Token ${cfg._secrets.apiKey}`,
      Accept: "application/json",
      "User-Agent": "Adaredi-Mintpay/2.0",
    },
    cache: "no-store",
  });

  if (res.status === 404) {
    return { approved: false, rawStatus: "Pending", amount: null };
  }

  if (!res.ok) {
    throw new Error(`Mintpay status lookup failed (${res.status}).`);
  }

  const payload = (await res.json().catch(() => ({}))) as {
    data?: { status?: string; total_price?: number | string };
    status?: string;
  };

  const rawStatus =
    typeof payload.data === "object" && payload.data?.status
      ? String(payload.data.status)
      : String(payload.status || "");

  const rawAmount =
    typeof payload.data === "object" && payload.data?.total_price !== undefined
      ? Number(payload.data.total_price)
      : NaN;

  return {
    approved: rawStatus === "Approved" || rawStatus.toLowerCase() === "approved",
    rawStatus,
    amount: Number.isFinite(rawAmount) ? rawAmount : null,
  };
}
