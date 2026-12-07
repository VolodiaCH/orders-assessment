import {
  calculateLineSubtotalMinor,
  getProductPriceMinor,
  type OrderCurrency,
  type OrderItemInput,
  type PricedCartLine,
  type Product,
} from "@orders/shared";

/**
 * Resolves cart items against the product catalog and computes per-line pricing
 * in the requested currency. Unknown product IDs are skipped.
 */
export function buildPricedCartLines(
  items: readonly OrderItemInput[],
  products: readonly Product[],
  currency: OrderCurrency,
): PricedCartLine[] {
  return items.flatMap((cartItem) => {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) {
      return [];
    }

    const unitPriceMinor = getProductPriceMinor(product, currency);
    const lineSubtotalMinor =
      unitPriceMinor !== null
        ? calculateLineSubtotalMinor(unitPriceMinor, cartItem.quantity)
        : null;

    return [
      {
        product,
        quantity: cartItem.quantity,
        unitPriceMinor,
        lineSubtotalMinor,
      },
    ];
  });
}
