import { Link } from "react-router-dom";
import {
  formatMinorToCurrency,
  type DeliveryCountry,
  type DiscountCoupon,
  type Order,
  type OrderCurrency,
  type OrderPricingBreakdown,
  type PricedCartLine,
} from "@orders/shared";
import { CartItemRow } from "./CartItemRow";
import { CartSummary } from "./CartSummary";

interface CartViewProps {
  pricedLines: PricedCartLine[];
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  isSignedIn: boolean;
  customerName?: string;
  activeCoupons: DiscountCoupon[];
  selectedCoupon: DiscountCoupon | null;
  pricing: OrderPricingBreakdown;
  hasMissingPriceLines: boolean;
  hasBlockingStockLines: boolean;
  hasBackorderLines: boolean;
  canCreateOrder: boolean;
  createdOrder: Order | null;
  onSelectCoupon: (code: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCreateOrder: () => void;
}

export function CartView({
  pricedLines,
  currency,
  deliveryCountry,
  isSignedIn,
  customerName,
  activeCoupons,
  selectedCoupon,
  pricing,
  hasMissingPriceLines,
  hasBlockingStockLines,
  hasBackorderLines,
  canCreateOrder,
  createdOrder,
  onSelectCoupon,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCreateOrder,
}: CartViewProps) {
  if (pricedLines.length === 0) {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">Cart</h1>
        </div>

        {createdOrder && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                Order created ({createdOrder.id})
              </h2>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                {createdOrder.orderStatus}
              </span>
            </div>
            <p className="mt-1 text-emerald-900">
              Your order has been created in local state with{" "}
              <span className="font-medium">{createdOrder.paymentStatus}</span>{" "}
              payment status.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-emerald-900">
              <span>
                Items:{" "}
                {createdOrder.items.reduce(
                  (sum, item) => sum + item.quantity,
                  0,
                )}
              </span>
              <span>
                Total:{" "}
                <strong>
                  {formatMinorToCurrency(
                    createdOrder.pricing.totalMinor,
                    createdOrder.pricing.currency,
                  )}
                </strong>
              </span>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Your shopping cart is empty.</p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Cart</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isSignedIn && customerName
              ? `Checkout preview for ${customerName} (${deliveryCountry} · ${currency}).`
              : `Estimated preview in default ${currency} (${deliveryCountry}).`}
          </p>
        </div>

        <button
          type="button"
          onClick={onClearCart}
          className="cursor-pointer rounded border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Clear cart
        </button>
      </div>

      {!isSignedIn && (
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center">
          <span>
            You are not signed in. Sign in to confirm your currency, VAT rate,
            coupons, and create an order.
          </span>
          <Link
            to="/sign-in"
            className="shrink-0 font-semibold underline hover:text-amber-700"
          >
            Sign in
          </Link>
        </div>
      )}

      {hasMissingPriceLines && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          One or more items do not have a price configured in {currency}. Remove
          them before creating an order.
        </div>
      )}

      {hasBlockingStockLines && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          One or more items are out of stock or exceed available stock. Adjust
          quantities or remove them before creating an order.
        </div>
      )}

      {hasBackorderLines && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your cart contains out-of-stock item(s) eligible for backorder. You
          can still create the order, but fulfillment may be delayed.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {pricedLines.map((line) => (
            <CartItemRow
              key={line.product.id}
              product={line.product}
              quantity={line.quantity}
              currency={currency}
              unitPriceMinor={line.unitPriceMinor}
              lineSubtotalMinor={line.lineSubtotalMinor}
              onUpdateQuantity={onUpdateQuantity}
              onRemove={onRemoveItem}
            />
          ))}
        </div>

        <CartSummary
          currency={currency}
          isSignedIn={isSignedIn}
          activeCoupons={activeCoupons}
          selectedCoupon={selectedCoupon}
          pricing={pricing}
          canCreateOrder={canCreateOrder}
          onSelectCoupon={onSelectCoupon}
          onCreateOrder={onCreateOrder}
        />
      </div>
    </section>
  );
}
