import type { Order, OrderStatus, StoreData } from "@/server/types";
import { isOrderInactive } from "@/lib/commerce";

export class StockAdjustmentError extends Error {}

/**
 * Adjusts product variant stock when an order transitions between active
 * (pending/confirmed/packed/shipped/delivered) and inactive (failed/cancelled) states.
 */
export function syncStockForStatusTransition(
  store: StoreData,
  order: Order,
  prevStatus: OrderStatus,
  nextStatus: OrderStatus
): void {
  const wasInactive = isOrderInactive(prevStatus);
  const willBeInactive = isOrderInactive(nextStatus);

  if (!wasInactive && willBeInactive) {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      if (variant) {
        variant.stock += item.quantity;
      }
    }
  } else if (wasInactive && !willBeInactive) {
    const deductions: Array<{ variant: { stock: number }; qty: number }> = [];
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      if (variant) {
        if (variant.stock < item.quantity) {
          throw new StockAdjustmentError(
            `Cannot activate order: only ${variant.stock} left in stock for ${item.productName} (${item.size}).`
          );
        }
        deductions.push({ variant, qty: item.quantity });
      }
    }
    for (const d of deductions) {
      d.variant.stock -= d.qty;
    }
  }
}
