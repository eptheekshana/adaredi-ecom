import type { PromoCode } from "@/server/types";
import { formatLKR } from "@/lib/commerce";

export interface PromoEvaluation {
  valid: boolean;
  code: string;
  discountType?: PromoCode["discountType"];
  discountAmount: number;
  freeShipping: boolean;
  message: string;
}

export function evaluatePromoCode(
  promoCodes: PromoCode[],
  rawCode: string,
  subtotal: number
): PromoEvaluation {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      code: "",
      discountAmount: 0,
      freeShipping: false,
      message: "Please enter a promo code.",
    };
  }

  const found = promoCodes.find(
    (p) => p.active && p.code.toUpperCase() === normalized
  );
  if (!found) {
    return {
      valid: false,
      code: normalized,
      discountAmount: 0,
      freeShipping: false,
      message: "Invalid or expired promo code.",
    };
  }

  if (subtotal < found.minSubtotal) {
    return {
      valid: false,
      code: found.code,
      discountAmount: 0,
      freeShipping: false,
      message: `Code ${found.code} requires a minimum subtotal of ${formatLKR(found.minSubtotal)}.`,
    };
  }

  if (found.discountType === "freeship") {
    return {
      valid: true,
      code: found.code,
      discountType: "freeship",
      discountAmount: 0,
      freeShipping: true,
      message: `${found.code} applied — Free islandwide delivery!`,
    };
  }

  const discountAmount =
    found.discountType === "percentage"
      ? Math.round((subtotal * found.value) / 100)
      : Math.min(subtotal, found.value);

  return {
    valid: true,
    code: found.code,
    discountType: found.discountType,
    discountAmount,
    freeShipping: false,
    message: `${found.code} applied — You saved ${formatLKR(discountAmount)}!`,
  };
}
