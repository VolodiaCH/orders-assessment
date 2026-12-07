import type { Product } from "../types";

export interface ProductStockStatus {
  isBlockedOutOfStock: boolean;
  isInsufficientStock: boolean;
  isBlockingStock: boolean;
  isBackorder: boolean;
  atMaxStock: boolean;
}

/**
 * Evaluates stock availability and backorder/blocking flags for a product at a requested quantity.
 */
export function getProductStockStatus(
  product: Product,
  quantity: number,
): ProductStockStatus {
  const isBlockedOutOfStock =
    product.inStock === 0 && !product.allowSellingWhenOutOfStock;
  const isInsufficientStock =
    product.inStock > 0 &&
    !product.allowSellingWhenOutOfStock &&
    quantity > product.inStock;
  const isBlockingStock = isBlockedOutOfStock || isInsufficientStock;
  const isBackorder =
    product.allowSellingWhenOutOfStock &&
    (product.inStock === 0 || quantity > product.inStock);
  const atMaxStock =
    !product.allowSellingWhenOutOfStock &&
    product.inStock > 0 &&
    quantity >= product.inStock;

  return {
    isBlockedOutOfStock,
    isInsufficientStock,
    isBlockingStock,
    isBackorder,
    atMaxStock,
  };
}
