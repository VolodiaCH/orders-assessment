import type { DiscountCoupon } from "@orders/shared";
import type { ActionResult } from "./result";

export type CouponValidationResult = ActionResult<{ coupon: DiscountCoupon }>;

/**
 * Validates and normalizes a new coupon against existing customer coupons.
 */
export function validateAndNormalizeCoupon(
  existingCoupons: readonly DiscountCoupon[],
  coupon: DiscountCoupon,
): CouponValidationResult {
  const normalizedCode = coupon.code.trim().toUpperCase();
  if (!normalizedCode) {
    return { ok: false, error: "Coupon code is required." };
  }

  const hasDuplicate = existingCoupons.some(
    (existing) => existing.code.toUpperCase() === normalizedCode,
  );
  if (hasDuplicate) {
    return { ok: false, error: `Coupon "${normalizedCode}" already exists.` };
  }

  if (
    !Number.isInteger(coupon.discountPercentage) ||
    coupon.discountPercentage < 1 ||
    coupon.discountPercentage > 100
  ) {
    return {
      ok: false,
      error: "Discount percentage must be a whole number between 1 and 100.",
    };
  }

  return {
    ok: true,
    coupon: {
      code: normalizedCode,
      discountPercentage: coupon.discountPercentage,
      category: coupon.category,
      expired: coupon.expired,
    },
  };
}
