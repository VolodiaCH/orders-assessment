import { describe, expect, it } from "vitest";
import type { DiscountCoupon, Product } from "../types";
import { buildPricedCartLines, calculateOrderPricing } from "./index";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-1",
    name: "Test Product",
    shortDescription: "",
    inStock: 10,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: { gbpMinor: 1000, eurMinor: 1200 },
    ...overrides,
  };
}

function priceLines(products: Product[], currency: "GBP" | "EUR" = "GBP") {
  const items = products.map((product) => ({ productId: product.id, quantity: 1 }));
  return buildPricedCartLines(items, products, currency);
}

describe("calculateOrderPricing", () => {
  it("applies VAT after discount, not before", () => {
    const product = makeProduct({ priceList: { gbpMinor: 10000 } });
    const coupon: DiscountCoupon = {
      code: "TEN",
      expired: false,
      discountPercentage: 10,
      category: null,
    };

    const pricing = calculateOrderPricing(priceLines([product]), "GBP", "GB", coupon);

    // subtotal 10000 - 10% discount = 9000 taxable, then 20% VAT on 9000 = 1800
    expect(pricing.subtotalMinor).toBe(10000);
    expect(pricing.discountMinor).toBe(1000);
    expect(pricing.taxableAmountMinor).toBe(9000);
    expect(pricing.vatMinor).toBe(1800);
    expect(pricing.totalMinor).toBe(10800);
  });

  it("ignores an expired coupon", () => {
    const product = makeProduct({ priceList: { gbpMinor: 10000 } });
    const coupon: DiscountCoupon = {
      code: "OLD",
      expired: true,
      discountPercentage: 50,
      category: null,
    };

    const pricing = calculateOrderPricing(priceLines([product]), "GBP", "GB", coupon);

    expect(pricing.discountMinor).toBe(0);
    expect(pricing.taxableAmountMinor).toBe(10000);
  });

  it("scopes a category-specific coupon to matching lines only", () => {
    const furniture = makeProduct({
      id: "prod-furniture",
      category: "furniture",
      priceList: { gbpMinor: 10000 },
    });
    const electronics = makeProduct({
      id: "prod-electronics",
      category: "electronics",
      priceList: { gbpMinor: 10000 },
    });
    const coupon: DiscountCoupon = {
      code: "FURN20",
      expired: false,
      discountPercentage: 20,
      category: "furniture",
    };

    const pricing = calculateOrderPricing(
      priceLines([furniture, electronics]),
      "GBP",
      "GB",
      coupon,
    );

    // Only the furniture line (10000) is eligible: 20% of 10000 = 2000.
    expect(pricing.subtotalMinor).toBe(20000);
    expect(pricing.discountMinor).toBe(2000);
  });

  it("applies a category-less coupon to every line", () => {
    const furniture = makeProduct({
      id: "prod-furniture",
      category: "furniture",
      priceList: { gbpMinor: 10000 },
    });
    const electronics = makeProduct({
      id: "prod-electronics",
      category: "electronics",
      priceList: { gbpMinor: 10000 },
    });
    const coupon: DiscountCoupon = {
      code: "ALL10",
      expired: false,
      discountPercentage: 10,
      category: null,
    };

    const pricing = calculateOrderPricing(
      priceLines([furniture, electronics]),
      "GBP",
      "GB",
      coupon,
    );

    expect(pricing.discountMinor).toBe(2000);
  });

  it("uses 20% VAT for GB and 23% for IE", () => {
    const product = makeProduct({ priceList: { gbpMinor: 10000, eurMinor: 10000 } });

    const gb = calculateOrderPricing(priceLines([product]), "GBP", "GB", null);
    const ie = calculateOrderPricing(priceLines([product], "EUR"), "EUR", "IE", null);

    expect(gb.vatRatePercentage).toBe(20);
    expect(gb.vatMinor).toBe(2000);
    expect(ie.vatRatePercentage).toBe(23);
    expect(ie.vatMinor).toBe(2300);
  });

  it("rounds a fractional discount/VAT amount with Math.round", () => {
    // 2501 minor units at 15% discount = 375.15 -> rounds to 375.
    const product = makeProduct({ priceList: { gbpMinor: 2501 } });
    const coupon: DiscountCoupon = {
      code: "FIFTEEN",
      expired: false,
      discountPercentage: 15,
      category: null,
    };

    const pricing = calculateOrderPricing(priceLines([product]), "GBP", "GB", coupon);

    expect(pricing.discountMinor).toBe(375);
    // taxable = 2501 - 375 = 2126; 20% VAT of 2126 = 425.2 -> rounds to 425.
    expect(pricing.taxableAmountMinor).toBe(2126);
    expect(pricing.vatMinor).toBe(425);
  });

  it("never lets the discount exceed the subtotal", () => {
    const product = makeProduct({ priceList: { gbpMinor: 1000 } });
    const coupon: DiscountCoupon = {
      code: "HUGE",
      expired: false,
      discountPercentage: 500,
      category: null,
    };

    const pricing = calculateOrderPricing(priceLines([product]), "GBP", "GB", coupon);

    expect(pricing.discountMinor).toBe(1000);
    expect(pricing.taxableAmountMinor).toBe(0);
    expect(pricing.vatMinor).toBe(0);
  });
});

describe("buildPricedCartLines", () => {
  it("skips unknown product ids instead of throwing", () => {
    const known = makeProduct({ id: "known" });
    const lines = buildPricedCartLines(
      [
        { productId: "known", quantity: 1 },
        { productId: "missing", quantity: 1 },
      ],
      [known],
      "GBP",
    );

    expect(lines).toHaveLength(1);
    expect(lines[0].product.id).toBe("known");
  });

  it("returns a null price when the product has no price in the requested currency", () => {
    const product = makeProduct({ priceList: { gbpMinor: 1000 } });
    const [line] = buildPricedCartLines([{ productId: product.id, quantity: 2 }], [product], "EUR");

    expect(line.unitPriceMinor).toBeNull();
    expect(line.lineSubtotalMinor).toBeNull();
  });
});
