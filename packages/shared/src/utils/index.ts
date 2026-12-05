import type { OrderCurrency } from "../types";

const CURRENCY_LOCALE: Record<OrderCurrency, string> = {
  GBP: "en-GB",
  EUR: "en-IE",
};

export function formatMinorToCurrency(
  amountMinor: number,
  currency: OrderCurrency,
): string {
  const majorAmount = amountMinor / 100;

  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(majorAmount);
}
