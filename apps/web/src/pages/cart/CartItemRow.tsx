import {
  formatMinorToCurrency,
  getProductStockStatus,
  type OrderCurrency,
  type Product,
} from "@orders/shared";

interface CartItemRowProps {
  product: Product;
  quantity: number;
  currency: OrderCurrency;
  unitPriceMinor: number | null;
  lineSubtotalMinor: number | null;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export function CartItemRow({
  product,
  quantity,
  currency,
  unitPriceMinor,
  lineSubtotalMinor,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const {
    isBlockedOutOfStock,
    isInsufficientStock,
    isBackorder,
    atMaxStock,
  } = getProductStockStatus(product, quantity);

  return (
    <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {product.name}
          </h2>
          {product.category && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
              {product.category}
            </span>
          )}
        </div>

        <div className="text-sm text-slate-600">
          {unitPriceMinor !== null ? (
            <span>
              Unit price: {formatMinorToCurrency(unitPriceMinor, currency)}
            </span>
          ) : (
            <span className="font-medium text-red-700">
              Missing price in {currency}
            </span>
          )}
        </div>

        {isBlockedOutOfStock && (
          <p className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700">
            Out of stock and cannot be ordered. Please remove this item.
          </p>
        )}

        {isInsufficientStock && (
          <p className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700">
            Only {product.inStock} in stock. Reduce quantity to continue.
          </p>
        )}

        {isBackorder && (
          <p className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-800">
            {product.inStock === 0
              ? "Out of stock — backorder allowed (fulfillment may be delayed)."
              : `Exceeds current stock (${product.inStock}) — remaining units will be backordered.`}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
        <div className="inline-flex items-center rounded border border-slate-300 bg-white">
          <button
            type="button"
            aria-label={`Decrease quantity of ${product.name}`}
            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
            className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            −
          </button>
          <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
            {quantity}
          </span>
          <button
            type="button"
            aria-label={`Increase quantity of ${product.name}`}
            disabled={isBlockedOutOfStock || atMaxStock}
            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
            className="cursor-pointer px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
          >
            +
          </button>
        </div>

        <div className="min-w-24 text-right">
          <div className="text-sm font-semibold text-slate-900">
            {lineSubtotalMinor !== null
              ? formatMinorToCurrency(lineSubtotalMinor, currency)
              : "—"}
          </div>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            className="mt-0.5 cursor-pointer text-xs font-medium text-slate-500 hover:text-red-600"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
