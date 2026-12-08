import { Link } from "react-router-dom";
import type { OrderCurrency, Product } from "@orders/shared";
import { ProductCard } from "./ProductCard";

export interface PricedProduct {
  product: Product;
  unitPriceMinor: number | null;
}

interface ProductsViewProps {
  products: PricedProduct[];
  currency: OrderCurrency;
  isSignedIn: boolean;
  customerName?: string;
  deliveryCountry?: string;
  fallbackCurrency: OrderCurrency;
  isLoading: boolean;
  error: string | null;
  getItemQuantity: (productId: string) => number;
  onAddProduct: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

export function ProductsView({
  products,
  currency,
  isSignedIn,
  customerName,
  deliveryCountry,
  fallbackCurrency,
  isLoading,
  error,
  getItemQuantity,
  onAddProduct,
  onUpdateQuantity,
}: ProductsViewProps) {
  const isFallbackCurrency = !isSignedIn;

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isSignedIn && customerName && deliveryCountry
              ? `Showing prices in ${currency} for ${customerName} (${deliveryCountry}).`
              : `Browse our catalog. Showing default ${fallbackCurrency} prices.`}
          </p>
        </div>

        <Link
          to="/cart"
          className="inline-flex w-fit items-center rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View cart
        </Link>
      </div>

      {!isSignedIn && (
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 sm:flex-row sm:items-center">
          <span>
            You are not signed in. Sign in to view prices in your account
            currency and apply eligible coupons.
          </span>
          <Link
            to="/sign-in"
            className="shrink-0 font-medium underline hover:text-blue-700"
          >
            Sign in
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load products: {error}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading products…
        </div>
      ) : products.length === 0 ? (
        !error && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No products are available right now.
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map(({ product, unitPriceMinor }) => (
            <ProductCard
              key={product.id}
              product={product}
              unitPriceMinor={unitPriceMinor}
              currency={currency}
              isFallbackCurrency={isFallbackCurrency}
              quantityInCart={getItemQuantity(product.id)}
              onAdd={onAddProduct}
              onUpdateQuantity={onUpdateQuantity}
            />
          ))}
        </div>
      )}
    </section>
  );
}
