import type {
  BedSize,
  CheckoutPaymentMethod,
  FabricTier,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/server/types";

export const EXTRA_PILLOWCASE_PRICE = 220;
export const TWILL_EXTRA_PILLOWCASE_PRICE = 220;
export const FULLY_COTTON_EXTRA_PILLOWCASE_PRICE = 250;
export const MAX_EXTRA_PILLOWCASES_PER_DESIGN = 3;
export const EXTRA_PILLOWCASE_SLUG = "extra-matching-pillow-case";
export const EXTRA_PILLOWCASE_VARIANT_ID = "epc-standard-each";
export const EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID = "epc-fully-cotton-each";
export const ADAREDI_WHATSAPP_NUMBER = "94789545620";

export function getExtraPillowcasePrice(fabricTier: FabricTier): number {
  return fabricTier === "fully-cotton"
    ? FULLY_COTTON_EXTRA_PILLOWCASE_PRICE
    : TWILL_EXTRA_PILLOWCASE_PRICE;
}

export function getExtraPillowcaseVariantMeta(fabricTier: FabricTier): {
  variantId: string;
  sku: string;
  price: number;
  tierLabel: string;
} {
  if (fabricTier === "fully-cotton") {
    return {
      variantId: EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID,
      sku: "ADR-EPC-FC-EA",
      price: FULLY_COTTON_EXTRA_PILLOWCASE_PRICE,
      tierLabel: "100% Cotton",
    };
  }
  return {
    variantId: EXTRA_PILLOWCASE_VARIANT_ID,
    sku: "ADR-EPC-EA",
    price: TWILL_EXTRA_PILLOWCASE_PRICE,
    tierLabel: "Twill Cotton",
  };
}

export function buildExtraPillowcaseWhatsAppUrl(
  designName: string,
  fabricTier?: FabricTier
): string {
  const tierText =
    fabricTier === "fully-cotton"
      ? "100% Fully Cotton (Rs. 250 each)"
      : fabricTier === "twill-cotton"
        ? "Twill Cotton (Rs. 220 each)"
        : "";
  const msg = `Hi Adaredi, I would like to check stock availability for more than ${MAX_EXTRA_PILLOWCASES_PER_DESIGN} extra matching pillow cases for "${designName}"${tierText ? ` (${tierText})` : ""}.`;
  return `https://wa.me/${ADAREDI_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function getCartLineKey(item: {
  variantId: string;
  designProductId?: string;
}): string {
  return item.designProductId
    ? `${item.variantId}::${item.designProductId}`
    : item.variantId;
}

export interface OfficialSizePricingRow {
  size: Exclude<BedSize, "Standard">;
  bedSize: string;
  sheetSize: string;
  flatPrice: number;
  fittedPrice: number;
  flatCompareAt?: number;
  fittedCompareAt?: number;
}

/**
 * Official Adaredi 100% Cotton / Fully Cotton Collection
 * Every set includes 1 Bedsheet & 2 Pillow Cases
 */
export const FULLY_COTTON_SPEC: OfficialSizePricingRow[] = [
  {
    size: "Single",
    bedSize: "6 x 3 ft",
    sheetSize: '100 x 60"',
    flatPrice: 1900,
    fittedPrice: 2300,
  },
  {
    size: "Double",
    bedSize: "6 x 4 ft",
    sheetSize: '100 x 72"',
    flatPrice: 2150,
    fittedPrice: 2550,
  },
  {
    size: "Queen",
    bedSize: "6 x 5 ft",
    sheetSize: '100 x 90"',
    flatPrice: 2400,
    fittedPrice: 2800,
  },
  {
    size: "King",
    bedSize: "6 x 6 ft",
    sheetSize: '100 x 100"',
    flatPrice: 2650,
    fittedPrice: 3050,
  },
  {
    size: "Super King",
    bedSize: "6 x 7 ft",
    sheetSize: '100 x 110"',
    flatPrice: 2900,
    fittedPrice: 3300,
  },
];

/**
 * Official Adaredi Twill Cotton Collection - Special Discount Price List
 * (Rs. 100 discount applied across all Twill Cotton sets)
 * Every set includes 1 Bedsheet & 2 Pillow Cases
 * Extra Pillow Case - Rs. 220 (Each)
 */
export const TWILL_COTTON_SPEC: OfficialSizePricingRow[] = [
  {
    size: "Single",
    bedSize: "6 x 3 ft",
    sheetSize: '90 x 60"',
    flatPrice: 1300,
    fittedPrice: 1800,
    flatCompareAt: 1400,
    fittedCompareAt: 1900,
  },
  {
    size: "Double",
    bedSize: "6 x 4 ft",
    sheetSize: '90 x 72"',
    flatPrice: 1500,
    fittedPrice: 1900,
    flatCompareAt: 1600,
    fittedCompareAt: 2000,
  },
  {
    size: "Queen",
    bedSize: "6 x 5 ft",
    sheetSize: '90 x 90"',
    flatPrice: 1650,
    fittedPrice: 2050,
    flatCompareAt: 1750,
    fittedCompareAt: 2150,
  },
  {
    size: "King",
    bedSize: "6 x 6 ft",
    sheetSize: '90 x 100"',
    flatPrice: 1800,
    fittedPrice: 2200,
    flatCompareAt: 1900,
    fittedCompareAt: 2300,
  },
  {
    size: "Super King",
    bedSize: "6 x 7 ft",
    sheetSize: '90 x 110"',
    flatPrice: 1950,
    fittedPrice: 2350,
    flatCompareAt: 2050,
    fittedCompareAt: 2450,
  },
];

export const SRI_LANKA_DISTRICTS = [
  "Colombo",
  "Gampaha",
  "Kalutara",
  "Kandy",
  "Matale",
  "Nuwara Eliya",
  "Galle",
  "Matara",
  "Hambantota",
  "Jaffna",
  "Kilinochchi",
  "Mannar",
  "Vavuniya",
  "Mullaitivu",
  "Batticaloa",
  "Ampara",
  "Trincomalee",
  "Kurunegala",
  "Puttalam",
  "Anuradhapura",
  "Polonnaruwa",
  "Badulla",
  "Monaragala",
  "Ratnapura",
  "Kegalle",
] as const;

export function calculateShippingFee(
  district: string,
  freeShippingPromo = false
): { fee: number; eta: string; isFree: boolean } {
  const normalized = district.trim().toLowerCase();
  const isColombo = normalized === "colombo";
  const isMetro = isColombo || normalized === "gampaha";
  const eta = isMetro ? "1–2 working days" : "2–4 working days";

  if (freeShippingPromo) {
    return { fee: 0, eta, isFree: true };
  }
  return {
    fee: isColombo ? 420 : 500,
    eta,
    isFree: false,
  };
}

export function formatLKR(amount: number): string {
  const rounded = Math.round(amount);
  return `Rs. ${rounded.toLocaleString("en-LK")}`;
}

export function getThreeInstallments(total: number): [number, number, number] {
  const roundedTotal = Math.round(total);
  const firstTwo = Math.floor(roundedTotal / 3);
  const finalPart = roundedTotal - firstTwo * 2;
  return [firstTwo, firstTwo, finalPart];
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function getMinPrice(product: Product): number {
  if (!product.variants.length) return 0;
  return Math.min(...product.variants.map((v) => v.price));
}

export function getMaxComparePrice(product: Product): number | undefined {
  const minVariant = [...product.variants].sort((a, b) => a.price - b.price)[0];
  return minVariant?.compareAtPrice;
}

export function getTotalStock(product: Product): number {
  return product.variants.reduce((acc, v) => acc + v.stock, 0);
}

export function formatVariantLabel(
  size: string,
  sheetStyle?: string
): string {
  if (!sheetStyle || sheetStyle === "Each") return size;
  return `${size} • ${sheetStyle}`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; step: number }
> = {
  pending: {
    label: "Order Placed",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    step: 1,
  },
  confirmed: {
    label: "Confirmed",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    step: 2,
  },
  packed: {
    label: "Packed & Quality Checked",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    step: 3,
  },
  shipped: {
    label: "Out for Delivery",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    step: 4,
  },
  delivered: {
    label: "Delivered",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    step: 5,
  },
  failed: {
    label: "Payment Failed",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    step: 0,
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    step: 0,
  },
};

export function isOrderInactive(status: OrderStatus): boolean {
  return status === "cancelled" || status === "failed";
}

export function requiresPaymentVerification(method: PaymentMethod): boolean {
  return (
    method === "payhere" ||
    method === "payments_lk" ||
    method === "mintpay" ||
    method === "bank_transfer"
  );
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery (COD)",
  payhere: "PayHere Online Payment",
  payments_lk: "Card Payments (Visa / Mastercard)",
  mintpay: "Mintpay (3 × 0% Installments)",
  koko: "Koko Pay (3 × 0% Installments)",
  bank_transfer: "Direct Bank Transfer",
  card: "Visa / Mastercard Online",
};

export const ALL_CHECKOUT_PAYMENT_METHODS: readonly CheckoutPaymentMethod[] = [
  "payments_lk",
  "mintpay",
  "koko",
  "payhere",
  "bank_transfer",
  "cod",
];

export function normalizePaymentMethodOrder(
  raw: unknown
): CheckoutPaymentMethod[] {
  const allowed = new Set<string>(ALL_CHECKOUT_PAYMENT_METHODS);
  const ordered: CheckoutPaymentMethod[] = [];
  const seen = new Set<CheckoutPaymentMethod>();

  if (Array.isArray(raw)) {
    for (const item of raw) {
      const val = String(item);
      if (allowed.has(val) && !seen.has(val as CheckoutPaymentMethod)) {
        const method = val as CheckoutPaymentMethod;
        seen.add(method);
        ordered.push(method);
      }
    }
  }

  for (const method of ALL_CHECKOUT_PAYMENT_METHODS) {
    if (!seen.has(method)) {
      seen.add(method);
      ordered.push(method);
    }
  }

  return ordered;
}

export function normalizeEnabledPaymentMethods(
  raw: unknown,
  customOrder?: unknown
): CheckoutPaymentMethod[] {
  const order = normalizePaymentMethodOrder(customOrder ?? raw);
  if (!Array.isArray(raw)) {
    return [...order];
  }
  const allowed = new Set<string>(ALL_CHECKOUT_PAYMENT_METHODS);
  const picked = new Set<CheckoutPaymentMethod>();
  for (const item of raw) {
    const val = String(item);
    if (allowed.has(val)) {
      picked.add(val as CheckoutPaymentMethod);
    }
  }
  if (picked.size === 0) {
    return [...order];
  }
  return order.filter((m) => picked.has(m));
}

export function isBnplPayment(method: string): boolean {
  return method === "mintpay" || method === "koko";
}

/**
 * Returns the undiscounted (regular) unit price for a cart line item.
 * Discounts (such as the Rs. 100 Twill Cotton discount) do not apply to Mintpay & Koko Pay.
 */
export function getRegularUnitPrice(item: {
  unitPrice: number;
  regularUnitPrice?: number;
  sku?: string;
  productSlug?: string;
}): number {
  if (item.regularUnitPrice && item.regularUnitPrice > item.unitPrice) {
    return item.regularUnitPrice;
  }
  // Fallback for items already stored in a visitor's cart before regularUnitPrice was added
  const sku = (item.sku || "").toUpperCase();
  const slug = (item.productSlug || "").toLowerCase();
  const isTwillSet =
    sku.startsWith("ADR-TC") ||
    (slug.startsWith("twill-") && slug !== EXTRA_PILLOWCASE_SLUG);
  return isTwillSet ? item.unitPrice + 100 : item.unitPrice;
}
