import {
  formatLKR,
  formatVariantLabel,
  PAYMENT_METHOD_LABELS,
} from "@/lib/commerce";
import type { Order } from "@/server/types";

const RESEND_API_URL = "https://api.resend.com/emails";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (
    process.env.RESEND_FROM_EMAIL || "adaredi.com <onboarding@resend.dev>"
  ).trim();
  const adminNotifyEmail = (process.env.ORDER_NOTIFICATION_EMAIL || "").trim();
  const appOrigin = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  return {
    apiKey,
    from,
    adminNotifyEmail,
    appOrigin,
    enabled: Boolean(apiKey),
  };
}

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
}

async function sendViaResend(params: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<EmailSendResult> {
  // Skip live outbound emails during isolated file-based verification runs
  if (process.env.ADAREDI_DB_PATH) {
    return { sent: false, skipped: true };
  }

  const cfg = getResendConfig();
  if (!cfg.enabled) {
    return { sent: false, skipped: true, error: "RESEND_API_KEY is not configured." };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: cfg.from,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
      cache: "no-store",
    });

    const body = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!res.ok) {
      const msg = body.message || body.name || `HTTP ${res.status}`;
      console.error(`[Adaredi Email] Resend send failed (${res.status}): ${msg}`);
      return { sent: false, error: msg };
    }

    return { sent: true, id: body.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error(`[Adaredi Email] Resend request error: ${msg}`);
    return { sent: false, error: msg };
  }
}

function buildOrderItemsHtml(order: Order): string {
  return order.items
    .map((item) => {
      const variant = formatVariantLabel(item.size, item.sheetStyle);
      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #e4e4e7;vertical-align:top;">
            <div style="font-size:14px;font-weight:700;color:#09090b;">${escapeHtml(item.productName)}</div>
            <div style="font-size:12px;color:#52525b;margin-top:2px;">${escapeHtml(variant)} &bull; Qty ${item.quantity} &bull; ${escapeHtml(item.sku)}</div>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #e4e4e7;text-align:right;vertical-align:top;font-size:14px;font-weight:700;color:#09090b;white-space:nowrap;">
            ${escapeHtml(formatLKR(item.lineTotal))}
          </td>
        </tr>`;
    })
    .join("");
}

function buildOrderEmailHtml(
  order: Order,
  heading: string,
  intro: string,
  appOrigin: string
): string {
  const trackingUrl = `${appOrigin}/order-confirmation/${encodeURIComponent(
    order.orderNumber
  )}?email=${encodeURIComponent(order.shippingAddress.email)}`;

  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod;
  const addr = order.shippingAddress;
  const addressLines = [
    addr.addressLine1,
    addr.addressLine2,
    `${addr.city}, ${addr.district}`,
    addr.postalCode,
    "Sri Lanka",
  ]
    .filter(Boolean)
    .map((line) => escapeHtml(String(line)))
    .join("<br/>");

  const discountRow =
    order.discountAmount > 0
      ? `<tr>
          <td style="padding:6px 0;font-size:13px;color:#065f46;">Discount</td>
          <td style="padding:6px 0;font-size:13px;color:#065f46;text-align:right;font-weight:600;">-${escapeHtml(formatLKR(order.discountAmount))}</td>
        </tr>`
      : "";

  const notesBlock = addr.notes
    ? `<div style="margin-top:14px;padding:12px 14px;border-radius:10px;background:#f4f4f5;font-size:12px;color:#3f3f46;">
         <strong>Order Notes:</strong> ${escapeHtml(addr.notes)}
       </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e4e4e7;">
            <tr>
              <td style="background:#09090b;padding:24px 28px;color:#ffffff;">
                <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">adaredi.com</div>
                <div style="font-size:12px;color:#a1a1aa;margin-top:4px;">Kadawatha, Sri Lanka &bull; Hotline / WhatsApp: 078 95 45 620</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#ecfdf5;color:#065f46;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">
                  Order ${escapeHtml(order.orderNumber)}
                </div>
                <h1 style="font-size:24px;line-height:1.25;margin:12px 0 8px;color:#09090b;">
                  ${escapeHtml(heading)}
                </h1>
                <p style="font-size:14px;line-height:1.6;color:#52525b;margin:0 0 22px;">
                  ${escapeHtml(intro)}
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid #09090b;">
                  ${buildOrderItemsHtml(order)}
                </table>

                <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">
                  <tr>
                    <td style="padding:6px 0;font-size:13px;color:#52525b;">Subtotal</td>
                    <td style="padding:6px 0;font-size:13px;color:#18181b;text-align:right;font-weight:600;">${escapeHtml(formatLKR(order.subtotal))}</td>
                  </tr>
                  ${discountRow}
                  <tr>
                    <td style="padding:6px 0;font-size:13px;color:#52525b;">Islandwide Delivery</td>
                    <td style="padding:6px 0;font-size:13px;color:#18181b;text-align:right;font-weight:600;">${order.shippingFee === 0 ? "FREE" : escapeHtml(formatLKR(order.shippingFee))}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 0 4px;border-top:1px solid #e4e4e7;font-size:16px;font-weight:800;color:#09090b;">Total</td>
                    <td style="padding:12px 0 4px;border-top:1px solid #e4e4e7;font-size:16px;font-weight:800;color:#09090b;text-align:right;">${escapeHtml(formatLKR(order.total))}</td>
                  </tr>
                </table>

                <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;">
                  <tr>
                    <td width="50%" style="padding:16px;vertical-align:top;font-size:12px;color:#3f3f46;line-height:1.55;">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#71717a;margin-bottom:6px;">Delivery Address</div>
                      <strong style="color:#09090b;">${escapeHtml(addr.fullName)}</strong><br/>
                      ${addressLines}<br/>
                      ${escapeHtml(addr.phone)}
                    </td>
                    <td width="50%" style="padding:16px;vertical-align:top;font-size:12px;color:#3f3f46;line-height:1.55;border-left:1px solid #e4e4e7;">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#71717a;margin-bottom:6px;">Payment &amp; Status</div>
                      <strong style="color:#09090b;">${escapeHtml(paymentLabel)}</strong><br/>
                      Status: ${escapeHtml(order.status.toUpperCase())}<br/>
                      ${order.paymentReference ? `Ref: ${escapeHtml(order.paymentReference)}<br/>` : ""}
                      Dispatched from Kadawatha, Sri Lanka
                    </td>
                  </tr>
                </table>

                ${notesBlock}

                <div style="margin-top:24px;text-align:center;">
                  <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#09090b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;">
                    View Order Confirmation
                  </a>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;text-align:center;line-height:1.5;">
                Need help with your order? Call or WhatsApp <strong style="color:#18181b;">078 95 45 620</strong><br/>
                &copy; ${new Date().getFullYear()} adaredi.com &bull; Kadawatha, Sri Lanka
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildOrderEmailText(order: Order, heading: string, intro: string, appOrigin: string): string {
  const lines = order.items.map(
    (item) =>
      `- ${item.productName} (${formatVariantLabel(item.size, item.sheetStyle)}) x${item.quantity}: ${formatLKR(item.lineTotal)}`
  );
  const trackingUrl = `${appOrigin}/order-confirmation/${encodeURIComponent(
    order.orderNumber
  )}?email=${encodeURIComponent(order.shippingAddress.email)}`;

  return [
    `adaredi.com | ${heading}`,
    `Order: ${order.orderNumber}`,
    "",
    intro,
    "",
    "Items:",
    ...lines,
    "",
    `Subtotal: ${formatLKR(order.subtotal)}`,
    ...(order.discountAmount > 0 ? [`Discount: -${formatLKR(order.discountAmount)}`] : []),
    `Delivery: ${order.shippingFee === 0 ? "FREE" : formatLKR(order.shippingFee)}`,
    `Total: ${formatLKR(order.total)}`,
    `Payment: ${PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}`,
    `Status: ${order.status.toUpperCase()}`,
    "",
    `Delivery to: ${order.shippingAddress.fullName}, ${order.shippingAddress.addressLine1}, ${order.shippingAddress.city}, ${order.shippingAddress.district} (${order.shippingAddress.phone})`,
    "",
    `Track your order: ${trackingUrl}`,
    "Hotline / WhatsApp: 078 95 45 620 • Kadawatha, Sri Lanka",
  ].join("\n");
}

export async function sendOrderPlacedEmails(order: Order): Promise<{
  customer: EmailSendResult;
  admin?: EmailSendResult;
}> {
  const cfg = getResendConfig();
  const heading = `Thank you, ${order.shippingAddress.fullName.split(/\s+/)[0] || "Valued Customer"}!`;
  const intro =
    order.paymentMethod === "payhere"
      ? "We have received your Adaredi order and are awaiting PayHere online payment confirmation. Once confirmed, our Kadawatha team will pack and dispatch it right away."
      : order.paymentMethod === "bank_transfer"
        ? "We have received your Adaredi order. Once your bank transfer is verified by our Kadawatha team, we will pack and dispatch your parcel."
        : "Your Adaredi order has been received! Our Kadawatha team is preparing your breathable cotton bedding for dispatch.";

  const customer = await sendViaResend({
    to: order.shippingAddress.email,
    subject: `Order Confirmed: ${order.orderNumber} | adaredi.com`,
    html: buildOrderEmailHtml(order, heading, intro, cfg.appOrigin),
    text: buildOrderEmailText(order, heading, intro, cfg.appOrigin),
  });

  if (!cfg.adminNotifyEmail) {
    return { customer };
  }

  const admin = await sendViaResend({
    to: cfg.adminNotifyEmail,
    subject: `[New Order] ${order.orderNumber} • ${formatLKR(order.total)} (${order.shippingAddress.district})`,
    html: buildOrderEmailHtml(
      order,
      `New Order Received (${order.shippingAddress.fullName})`,
      `A new order was placed on adaredi.com for ${formatLKR(order.total)}.`,
      cfg.appOrigin
    ),
    text: buildOrderEmailText(
      order,
      `New Order Received (${order.shippingAddress.fullName})`,
      `A new order was placed on adaredi.com for ${formatLKR(order.total)}.`,
      cfg.appOrigin
    ),
    replyTo: order.shippingAddress.email,
  });

  return { customer, admin };
}

export async function sendPaymentConfirmedEmail(order: Order): Promise<{
  customer: EmailSendResult;
  admin?: EmailSendResult;
}> {
  const cfg = getResendConfig();
  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.paymentMethod] || "Online Payment";
  const heading = "Payment Complete: Order Confirmed";
  const intro = `Your payment via ${paymentLabel} for order ${order.orderNumber} is complete. Our Kadawatha team is now packing your breathable cotton bedding for delivery.`;

  const customer = await sendViaResend({
    to: order.shippingAddress.email,
    subject: `Order Confirmed: ${order.orderNumber} | adaredi.com`,
    html: buildOrderEmailHtml(order, heading, intro, cfg.appOrigin),
    text: buildOrderEmailText(order, heading, intro, cfg.appOrigin),
  });

  if (!cfg.adminNotifyEmail) {
    return { customer };
  }

  const admin = await sendViaResend({
    to: cfg.adminNotifyEmail,
    subject: `[Paid Order] ${order.orderNumber} • ${formatLKR(order.total)} (${order.shippingAddress.district})`,
    html: buildOrderEmailHtml(
      order,
      `Paid Order Confirmed (${order.shippingAddress.fullName})`,
      `Payment via ${paymentLabel} succeeded for order ${order.orderNumber} (${formatLKR(order.total)}).`,
      cfg.appOrigin
    ),
    text: buildOrderEmailText(
      order,
      `Paid Order Confirmed (${order.shippingAddress.fullName})`,
      `Payment via ${paymentLabel} succeeded for order ${order.orderNumber} (${formatLKR(order.total)}).`,
      cfg.appOrigin
    ),
    replyTo: order.shippingAddress.email,
  });

  return { customer, admin };
}
