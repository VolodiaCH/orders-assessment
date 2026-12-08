import { Link } from "react-router-dom";
import {
  formatMinorToCurrency,
  type DiscountCoupon,
  type OrderCurrency,
  type OrderPricingBreakdown,
} from "@orders/shared";

interface CartSummaryProps {
  currency: OrderCurrency;
  isSignedIn: boolean;
  activeCoupons: DiscountCoupon[];
  selectedCoupon: DiscountCoupon | null;
  pricing: OrderPricingBreakdown;
  canCreateOrder: boolean;
  isCreatingOrder: boolean;
  onSelectCoupon: (code: string) => void;
  onCreateOrder: () => void;
}

export function CartSummary({
  currency,
  isSignedIn,
  activeCoupons,
  selectedCoupon,
  pricing,
  canCreateOrder,
  isCreatingOrder,
  onSelectCoupon,
  onCreateOrder,
}: CartSummaryProps) {
  return (
    <aside className="h-fit space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
      <h2 className="text-lg font-semibold text-slate-900">Estimated total</h2>

      {isSignedIn && activeCoupons.length > 0 && (
        <div>
          <label
            htmlFor="cart-coupon"
            className="block text-xs font-medium uppercase tracking-wide text-slate-500"
          >
            Discount coupon
          </label>
          <select
            id="cart-coupon"
            value={selectedCoupon?.code ?? ""}
            onChange={(e) => onSelectCoupon(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="">No coupon</option>
            {activeCoupons.map((coupon) => (
              <option key={coupon.code} value={coupon.code}>
                {coupon.code} — {coupon.discountPercentage}% off{" "}
                {coupon.category ? `(${coupon.category})` : "(all items)"}
              </option>
            ))}
          </select>
        </div>
      )}

      <dl className="space-y-2 border-t border-slate-100 pt-3 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <dt>Subtotal</dt>
          <dd className="font-medium text-slate-900">
            {formatMinorToCurrency(pricing.subtotalMinor, currency)}
          </dd>
        </div>

        {pricing.discountMinor > 0 && (
          <div className="flex items-center justify-between text-emerald-700">
            <dt>
              Discount{" "}
              {selectedCoupon ? `(${selectedCoupon.code})` : "preview"}
            </dt>
            <dd className="font-medium">
              −{formatMinorToCurrency(pricing.discountMinor, currency)}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between text-slate-600">
          <dt>
            VAT ({pricing.vatRatePercentage}% · {pricing.deliveryCountry}
            {!isSignedIn ? " est." : ""})
          </dt>
          <dd className="font-medium text-slate-900">
            {formatMinorToCurrency(pricing.vatMinor, currency)}
          </dd>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
          <dt>Total</dt>
          <dd>{formatMinorToCurrency(pricing.totalMinor, currency)}</dd>
        </div>
      </dl>

      {isSignedIn ? (
        <button
          type="button"
          disabled={!canCreateOrder}
          onClick={onCreateOrder}
          className="w-full cursor-pointer rounded bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {isCreatingOrder ? "Creating order…" : "Create order"}
        </button>
      ) : (
        <Link
          to="/sign-in"
          className="block w-full rounded bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-slate-800"
        >
          Sign in to create order
        </Link>
      )}
    </aside>
  );
}
