import { Link } from "react-router-dom";
import type {
  DeliveryCountry,
  DiscountCoupon,
  OrderCurrency,
  OrderPricingBreakdown,
  PricedCartLine,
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
  hasCartItems: boolean;
  isLoadingProducts: boolean;
  productsError: string | null;
  hasMissingPriceLines: boolean;
  hasBlockingStockLines: boolean;
  hasBackorderLines: boolean;
  orphanedItemCount: number;
  canCreateOrder: boolean;
  isCreatingOrder: boolean;
  orderError: string | null;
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
  hasCartItems,
  isLoadingProducts,
  productsError,
  hasMissingPriceLines,
  hasBlockingStockLines,
  hasBackorderLines,
  orphanedItemCount,
  canCreateOrder,
  isCreatingOrder,
  orderError,
  onSelectCoupon,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCreateOrder,
}: CartViewProps) {
  if (!hasCartItems) {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">Cart</h1>
        </div>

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

  if (isLoadingProducts) {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">Cart</h1>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Checking current stock and prices…
        </div>
      </section>
    );
  }

  if (pricedLines.length === 0) {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">Cart</h1>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            Your cart items are no longer available.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Browse products
            </Link>
            <button
              type="button"
              onClick={onClearCart}
              className="cursor-pointer rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear cart
            </button>
          </div>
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

      {productsError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not refresh product stock and prices: {productsError}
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

      {orphanedItemCount > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {orphanedItemCount} item(s) in your cart are no longer available and
          were excluded from checkout.
        </div>
      )}

      {orderError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not create order: {orderError}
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
          isCreatingOrder={isCreatingOrder}
          onSelectCoupon={onSelectCoupon}
          onCreateOrder={onCreateOrder}
        />
      </div>
    </section>
  );
}
