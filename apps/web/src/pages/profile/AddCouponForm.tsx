import type { SubmitEvent } from "react";
import type { ProductCategory } from "@orders/shared";

export type CouponCategoryOption = "all" | Exclude<ProductCategory, null>;

function isCouponCategoryOption(value: string): value is CouponCategoryOption {
  return value === "all" || value === "furniture" || value === "electronics";
}

interface AddCouponFormProps {
  code: string;
  discountPercentage: string;
  category: CouponCategoryOption;
  expired: boolean;
  formError: string | null;
  isSubmitting: boolean;
  onCodeChange: (value: string) => void;
  onDiscountPercentageChange: (value: string) => void;
  onCategoryChange: (value: CouponCategoryOption) => void;
  onExpiredChange: (value: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}

export function AddCouponForm({
  code,
  discountPercentage,
  category,
  expired,
  formError,
  isSubmitting,
  onCodeChange,
  onDiscountPercentageChange,
  onCategoryChange,
  onExpiredChange,
  onSubmit,
}: AddCouponFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 border-t border-slate-200 pt-6"
      noValidate
    >
      <h3 className="text-sm font-semibold text-slate-900">Add test coupon</h3>

      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="coupon-code"
            className="block text-xs font-medium text-slate-700"
          >
            Code
          </label>
          <input
            id="coupon-code"
            type="text"
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            placeholder="SAVE15"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 uppercase focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="coupon-discount"
            className="block text-xs font-medium text-slate-700"
          >
            Discount percentage (1–100)
          </label>
          <input
            id="coupon-discount"
            type="number"
            min={1}
            max={100}
            step={1}
            value={discountPercentage}
            onChange={(e) => onDiscountPercentageChange(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="coupon-category"
            className="block text-xs font-medium text-slate-700"
          >
            Category
          </label>
          <select
            id="coupon-category"
            value={category}
            onChange={(e) => {
              if (isCouponCategoryOption(e.target.value)) {
                onCategoryChange(e.target.value);
              }
            }}
            className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All categories</option>
            <option value="furniture">Furniture</option>
            <option value="electronics">Electronics</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={expired}
            onChange={(e) => onExpiredChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
          <span>Expired</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="cursor-pointer rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSubmitting ? "Adding…" : "Add coupon"}
        </button>
      </div>

      {formError && (
        <div className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}
    </form>
  );
}
