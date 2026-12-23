import { PaymentsLk, WEBHOOK_SIGNATURE_HEADER } from "@payments-lk/node";
import type { Order } from "@/server/types";

export { WEBHOOK_SIGNATURE_HEADER };

export function getPaymentsLkConfig() {
  const secretKey = (process.env.PAYMENTS_LK_SECRET_KEY || "").trim();
  const webhookSecret = (process.env.PAYMENTS_LK_WEBHOOK_SECRET || "").trim();

  return {
    hasSecretKey: Boolean(secretKey),
    hasWebhookSecret: Boolean(webhookSecret),
    mode: secretKey.startsWith("sk_live_")
      ? ("live" as const)
      : ("test" as const),
    ready: Boolean(secretKey),
    _secrets: {
      secretKey,
      webhookSecret,
    },
  };
}

function getClient(): PaymentsLk | null {
  const cfg = getPaymentsLkConfig();
  if (!cfg._secrets.secretKey) return null;
  return new PaymentsLk(cfg._secrets.secretKey);
}

/**
 * Creates a server-priced Payments.lk hosted checkout session using @payments-lk/node.
 * Amounts are strictly computed on the server in integer cents of LKR (Rs. 1,000 = 100000).
 */
export async function createPaymentsLkCheckout(params: {
  order: Order;
  appOrigin: string;
}): Promise<
  | {
      mode: "hosted";
      env: "test" | "live";
      checkoutId: string;
      checkoutUrl: string;
    }
  | {
      mode: "pending_credentials";
      message: string;
    }
> {
  const client = getClient();
  const cfg = getPaymentsLkConfig();

  if (!client) {
    return {
      mode: "pending_credentials",
      message:
        "Payments.lk is ready. Add PAYMENTS_LK_SECRET_KEY (and PAYMENTS_LK_WEBHOOK_SECRET) in .env.local to enable live hosted checkout redirect.",
    };
  }

  const origin = params.appOrigin.replace(/\/$/, "");
  const { order } = params;
  const emailQuery = encodeURIComponent(order.shippingAddress.email);
  const amountCents = Math.round(order.total * 100);

  const checkout = await client.checkouts.create(
    {
      amountCents,
      description: `Adaredi Order ${order.orderNumber} (${order.items.length} item${order.items.length === 1 ? "" : "s"})`,
      reference: order.orderNumber,
      customer: {
        name: order.shippingAddress.fullName,
        email: order.shippingAddress.email,
        phone: order.shippingAddress.phone,
      },
      successUrl: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&payments_lk=success`,
      cancelUrl: `${origin}/order-confirmation/${encodeURIComponent(order.orderNumber)}?email=${emailQuery}&payments_lk=cancelled`,
    },
    {
      idempotencyKey: `adaredi-${order.orderNumber}`,
    }
  );

  return {
    mode: "hosted",
    env: cfg.mode,
    checkoutId: checkout.id,
    checkoutUrl: checkout.url,
  };
}

/**
 * Verifies a Payments.lk webhook event using the raw request body bytes and
 * the `payments-signature` header against PAYMENTS_LK_WEBHOOK_SECRET.
 */
export function verifyPaymentsLkWebhook(
  rawBody: string,
  signatureHeader: string | null
) {
  const cfg = getPaymentsLkConfig();
  if (!cfg._secrets.webhookSecret) {
    throw new Error("PAYMENTS_LK_WEBHOOK_SECRET is not configured on the server.");
  }
  const client = new PaymentsLk(cfg._secrets.secretKey || "sk_test_webhook_verify");
  return client.webhooks.constructEvent(
    rawBody,
    signatureHeader,
    cfg._secrets.webhookSecret
  );
}
