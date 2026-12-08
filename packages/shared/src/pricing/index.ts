import type {
  DeliveryCountry,
  DiscountCoupon,
  OrderCurrency,
  OrderItemInput,
  OrderPricingBreakdown,
  Product,
} from "../types";

export const VAT_RATE_BY_COUNTRY: Record<DeliveryCountry, number> = {
  GB: 20,
  IE: 23,
};

export function getVatRatePercentage(country: DeliveryCountry): number {
  return VAT_RATE_BY_COUNTRY[country];
}

export function getProductPriceMinor(
  product: Product,
  currency: OrderCurrency,
): number | null {
  const price =
    currency === "GBP" ? product.priceList.gbpMinor : product.priceList.eurMinor;

  return typeof price === "number" && Number.isFinite(price)
    ? Math.round(price)
    : null;
}

export function calculateLineSubtotalMinor(
  unitPriceMinor: number,
  quantity: number,
): number {
  return Math.round(unitPriceMinor * quantity);
}

export interface PricedCartLine {
  product: Product;
  quantity: number;
  unitPriceMinor: number | null;
  lineSubtotalMinor: number | null;
}

/**
 * Resolves order items against the product catalog and computes per-line
 * pricing in the requested currency. Unknown product IDs are skipped.
 */
export function buildPricedCartLines(
  items: readonly OrderItemInput[],
  products: readonly Product[],
  currency: OrderCurrency,
): PricedCartLine[] {
  return items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      return [];
    }

    const unitPriceMinor = getProductPriceMinor(product, currency);
    const lineSubtotalMinor =
      unitPriceMinor !== null
        ? calculateLineSubtotalMinor(unitPriceMinor, item.quantity)
        : null;

    return [
      {
        product,
        quantity: item.quantity,
        unitPriceMinor,
        lineSubtotalMinor,
      },
    ];
  });
}

export function calculateOrderPricing(
  lines: readonly PricedCartLine[],
  currency: OrderCurrency,
  deliveryCountry: DeliveryCountry,
  coupon: DiscountCoupon | null,
): OrderPricingBreakdown {
  const subtotalMinor = lines.reduce(
    (sum, line) =>
      sum +
      (line.lineSubtotalMinor !== null
        ? Math.round(line.lineSubtotalMinor)
        : 0),
    0,
  );

  let discountMinor = 0;
  if (coupon && !coupon.expired) {
    const eligibleSubtotalMinor = lines.reduce((sum, line) => {
      if (line.lineSubtotalMinor === null) {
        return sum;
      }
      if (coupon.category === null || line.product.category === coupon.category) {
        return sum + Math.round(line.lineSubtotalMinor);
      }
      return sum;
    }, 0);

    const rawDiscountMinor = Math.round(
      (eligibleSubtotalMinor * coupon.discountPercentage) / 100,
    );
    discountMinor = Math.min(subtotalMinor, Math.max(0, rawDiscountMinor));
  }

  const taxableAmountMinor = Math.max(0, subtotalMinor - discountMinor);
  const vatRatePercentage = getVatRatePercentage(deliveryCountry);
  const vatMinor = Math.round((taxableAmountMinor * vatRatePercentage) / 100);
  const totalMinor = taxableAmountMinor + vatMinor;

  return {
    currency,
    deliveryCountry,
    subtotalMinor,
    discountMinor,
    taxableAmountMinor,
    vatRatePercentage,
    vatMinor,
    totalMinor,
  };
}
