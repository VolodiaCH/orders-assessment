import {
  formatMinorToCurrency,
  getProductStockStatus,
  type OrderCurrency,
  type Product,
} from "@orders/shared";
import { BackorderNotice } from "../../components/BackorderNotice";
import { QuantityStepper } from "../../components/QuantityStepper";
import { formatProductCategory } from "../../utils/format";

interface ProductCardProps {
  product: Product;
  unitPriceMinor: number | null;
  currency: OrderCurrency;
  isFallbackCurrency: boolean;
  quantityInCart: number;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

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

  const categoryLabel = formatProductCategory(product.category);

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

        {isBackorder && <BackorderNotice inStock={product.inStock} />}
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
              <QuantityStepper
                productName={product.name}
                quantity={quantityInCart}
                disableIncrease={atMaxStock || cannotAdd}
                onDecrease={() =>
                  onUpdateQuantity(product.id, quantityInCart - 1)
                }
                onIncrease={() =>
                  onUpdateQuantity(product.id, quantityInCart + 1)
                }
              />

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
