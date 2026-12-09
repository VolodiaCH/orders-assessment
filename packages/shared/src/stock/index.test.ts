import { describe, expect, it } from "vitest";
import type { Product } from "../types";
import { getProductStockStatus } from "./index";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-1",
    name: "Test Product",
    shortDescription: "",
    inStock: 10,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: { gbpMinor: 1000 },
    ...overrides,
  };
}

describe("getProductStockStatus", () => {
  it("blocks ordering when out of stock and backorders are disallowed", () => {
    const product = makeProduct({ inStock: 0, allowSellingWhenOutOfStock: false });

    const status = getProductStockStatus(product, 1);

    expect(status.isBlockedOutOfStock).toBe(true);
    expect(status.isBlockingStock).toBe(true);
    expect(status.isBackorder).toBe(false);
  });

  it("allows a backorder warning when out of stock and backorders are allowed", () => {
    const product = makeProduct({ inStock: 0, allowSellingWhenOutOfStock: true });

    const status = getProductStockStatus(product, 1);

    expect(status.isBlockedOutOfStock).toBe(false);
    expect(status.isBlockingStock).toBe(false);
    expect(status.isBackorder).toBe(true);
  });

  it("blocks ordering more than available stock when backorders are disallowed", () => {
    const product = makeProduct({ inStock: 3, allowSellingWhenOutOfStock: false });

    const status = getProductStockStatus(product, 5);

    expect(status.isInsufficientStock).toBe(true);
    expect(status.isBlockingStock).toBe(true);
  });

  it("allows ordering more than available stock as a backorder when permitted", () => {
    const product = makeProduct({ inStock: 3, allowSellingWhenOutOfStock: true });

    const status = getProductStockStatus(product, 5);

    expect(status.isInsufficientStock).toBe(false);
    expect(status.isBlockingStock).toBe(false);
    expect(status.isBackorder).toBe(true);
  });

  it("allows ordering within available stock without flags", () => {
    const product = makeProduct({ inStock: 5, allowSellingWhenOutOfStock: false });

    const status = getProductStockStatus(product, 3);

    expect(status.isBlockingStock).toBe(false);
    expect(status.isBackorder).toBe(false);
  });

  it("flags atMaxStock when ordering exactly the remaining stock", () => {
    const product = makeProduct({ inStock: 5, allowSellingWhenOutOfStock: false });

    const status = getProductStockStatus(product, 5);

    expect(status.atMaxStock).toBe(true);
    expect(status.isBlockingStock).toBe(false);
  });
});
