import {
  formatMinorToCurrency,
  getProductStockStatus,
  type OrderCurrency,
  type Product,
  type ProductCategory,
} from "@orders/shared";

interface ProductCardProps {
  product: Product;
  unitPriceMinor: number | null;
  currency: OrderCurrency;
  isFallbackCurrency: boolean;
  quantityInCart: number;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

const CATEGORY_LABELS: Record<Exclude<ProductCategory, null>, string> = {
  furniture: "Furniture",
  electronics: "Electronics",
};

export function ProductCard({
  product,
  unitPriceMinor,
  currency,
  isFallbackCurrency,
  quantityInCart,
  onAdd,
  onUpdateQuantity,
}: ProductCardProps) {
  const { isBlockedOutOfStock, isBackorder, atMaxStock } = getProductStockStatus(
    product,
    quantityInCart,
  );
  const isMissingPrice = unitPriceMinor === null;
  const cannotAdd = isBlockedOutOfStock || isMissingPrice;

  const categoryLabel = product.category
    ? CATEGORY_LABELS[product.category]
    : "General";

  return (
    <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {categoryLabel}
          </span>

          {isBackorder ? (
            <span className="inline-block rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
              Backorder
            </span>
          ) : product.inStock > 0 ? (
            <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
              In stock ({product.inStock})
            </span>
          ) : (
            <span className="inline-block rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
              Out of stock
            </span>
          )}
        </div>

        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {product.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {product.shortDescription}
          </p>
        </div>

        {isBackorder && (
          <p className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            {product.inStock === 0
              ? "Out of stock — backorder allowed (fulfillment may be delayed)."
              : `Exceeds current stock (${product.inStock}) — remaining units will be backordered.`}
          </p>
        )}
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          {unitPriceMinor !== null ? (
            <div>
              <span className="text-lg font-semibold text-slate-900">
                {formatMinorToCurrency(unitPriceMinor, currency)}
              </span>
              {isFallbackCurrency && (
                <span className="ml-1.5 text-xs text-slate-500">
                  ({currency} default)
                </span>
              )}
            </div>
          ) : (
            <span className="text-sm font-medium text-amber-700">
              Price unavailable in {currency}
            </span>
          )}
        </div>

        {quantityInCart === 0 ? (
          <button
            type="button"
            disabled={cannotAdd}
            onClick={() => onAdd(product.id)}
            className="w-full cursor-pointer rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isBlockedOutOfStock
              ? "Out of stock"
              : isMissingPrice
                ? `Unavailable in ${currency}`
                : isBackorder
                  ? "Add to cart (backorder)"
                  : "Add to cart"}
          </button>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center rounded border border-slate-300 bg-white">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${product.name}`}
                  onClick={() =>
                    onUpdateQuantity(product.id, quantityInCart - 1)
                  }
                  className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
                  {quantityInCart}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${product.name}`}
                  disabled={atMaxStock || cannotAdd}
                  onClick={() =>
                    onUpdateQuantity(product.id, quantityInCart + 1)
                  }
                  className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, 0)}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:text-red-600"
              >
                Remove
              </button>
            </div>

            {atMaxStock && (
              <p className="text-xs text-slate-500">
                Max available stock ({product.inStock}) in cart.
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
