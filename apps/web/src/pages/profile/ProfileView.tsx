import type { SubmitEvent } from "react";
import type { Customer, ProductCategory } from "@orders/shared";

export type CouponCategoryOption = "all" | Exclude<ProductCategory, null>;

interface ProfileViewProps {
  customer: Customer;
  code: string;
  discountPercentage: string;
  category: CouponCategoryOption;
  expired: boolean;
  formError: string | null;
  onCodeChange: (value: string) => void;
  onDiscountPercentageChange: (value: string) => void;
  onCategoryChange: (value: CouponCategoryOption) => void;
  onExpiredChange: (value: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onToggleCouponExpired: (code: string) => void;
  onRemoveCoupon: (code: string) => void;
}

const CATEGORY_LABELS: Record<Exclude<ProductCategory, null>, string> = {
  furniture: "Furniture",
  electronics: "Electronics",
};

function formatCouponCategory(category: ProductCategory): string {
  if (category === null) {
    return "All categories";
  }

  return CATEGORY_LABELS[category];
}

export function ProfileView({
  customer,
  code,
  discountPercentage,
  category,
  expired,
  formError,
  onCodeChange,
  onDiscountPercentageChange,
  onCategoryChange,
  onExpiredChange,
  onSubmit,
  onToggleCouponExpired,
  onRemoveCoupon,
}: ProfileViewProps) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect your account details and manage local test discount coupons.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Account details
        </h2>

        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Name
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.name}
            </dd>
          </div>

          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Email
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.email}
            </dd>
          </div>

          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Delivery country
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.deliveryCountry}
            </dd>
          </div>

          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Order currency
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.orderCurrency}
            </dd>
          </div>

          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Completed orders
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.completedOrdersCount}
            </dd>
          </div>

          <div className="rounded border border-slate-100 bg-slate-50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Abandoned orders
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {customer.abandonedOrdersCount}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Discount coupons
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Active coupons appear at checkout. Changes are saved locally in
              your browser.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {customer.discountCoupons.length}{" "}
            {customer.discountCoupons.length === 1 ? "coupon" : "coupons"}
          </span>
        </div>

        {customer.discountCoupons.length === 0 ? (
          <div className="mt-4 rounded border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No discount coupons attached to this customer yet.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200 rounded border border-slate-200">
            {customer.discountCoupons.map((coupon) => (
              <li
                key={coupon.code}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {coupon.code}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {coupon.discountPercentage}% off
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {formatCouponCategory(coupon.category)}
                    </span>
                    {coupon.expired ? (
                      <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Expired
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                        Active
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleCouponExpired(coupon.code)}
                    className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {coupon.expired ? "Mark active" : "Mark expired"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCoupon(coupon.code)}
                    className="cursor-pointer rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={onSubmit}
          className="mt-6 border-t border-slate-200 pt-6"
          noValidate
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Add test coupon
          </h3>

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
                onChange={(e) =>
                  onCategoryChange(e.target.value as CouponCategoryOption)
                }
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
              className="cursor-pointer rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Add coupon
            </button>
          </div>

          {formError && (
            <div className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
