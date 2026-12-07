import {
  formatMinorToCurrency,
  type OrderPricingBreakdown as OrderPricingBreakdownData,
} from "@orders/shared";

interface OrderPricingBreakdownProps {
  pricing: OrderPricingBreakdownData;
  appliedCouponCode?: string | null;
}

export function OrderPricingBreakdown({
  pricing,
  appliedCouponCode,
}: OrderPricingBreakdownProps) {
  const { currency } = pricing;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">
          Pricing breakdown
        </h2>
        {appliedCouponCode ? (
          <span className="inline-flex items-center rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200 ring-inset">
            Coupon: {appliedCouponCode}
          </span>
        ) : null}
      </div>

      <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <dt>Subtotal</dt>
          <dd className="font-medium text-slate-900">
            {formatMinorToCurrency(pricing.subtotalMinor, currency)}
          </dd>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <dt>
            Discount{appliedCouponCode ? ` (${appliedCouponCode})` : ""}
          </dt>
          <dd
            className={`font-medium ${
              pricing.discountMinor > 0 ? "text-emerald-700" : "text-slate-900"
            }`}
          >
            {pricing.discountMinor > 0
              ? `−${formatMinorToCurrency(pricing.discountMinor, currency)}`
              : formatMinorToCurrency(0, currency)}
          </dd>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <dt>Taxable amount</dt>
          <dd className="font-medium text-slate-900">
            {formatMinorToCurrency(pricing.taxableAmountMinor, currency)}
          </dd>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <dt>
            VAT ({pricing.vatRatePercentage}% · {pricing.deliveryCountry})
          </dt>
          <dd className="font-medium text-slate-900">
            {formatMinorToCurrency(pricing.vatMinor, currency)}
          </dd>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
          <dt>Total payable</dt>
          <dd>{formatMinorToCurrency(pricing.totalMinor, currency)}</dd>
        </div>
      </dl>
    </section>
  );
}
