import type { SubmitEvent } from "react";
import type { Customer } from "@orders/shared";
import { AccountDetailsCard } from "./AccountDetailsCard";
import { AddCouponForm, type CouponCategoryOption } from "./AddCouponForm";
import { CouponListItem } from "./CouponListItem";

export type { CouponCategoryOption } from "./AddCouponForm";

interface ProfileViewProps {
  customer: Customer;
  code: string;
  discountPercentage: string;
  category: CouponCategoryOption;
  expired: boolean;
  formError: string | null;
  isSubmitting: boolean;
  pendingCode: string | null;
  onCodeChange: (value: string) => void;
  onDiscountPercentageChange: (value: string) => void;
  onCategoryChange: (value: CouponCategoryOption) => void;
  onExpiredChange: (value: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onToggleCouponExpired: (code: string) => void;
  onRemoveCoupon: (code: string) => void;
}

export function ProfileView({
  customer,
  code,
  discountPercentage,
  category,
  expired,
  formError,
  isSubmitting,
  pendingCode,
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

      <AccountDetailsCard customer={customer} />

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Discount coupons
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Active coupons appear at checkout.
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
              <CouponListItem
                key={coupon.code}
                coupon={coupon}
                isPending={pendingCode === coupon.code}
                onToggleExpired={onToggleCouponExpired}
                onRemove={onRemoveCoupon}
              />
            ))}
          </ul>
        )}

        <AddCouponForm
          code={code}
          discountPercentage={discountPercentage}
          category={category}
          expired={expired}
          formError={formError}
          isSubmitting={isSubmitting}
          onCodeChange={onCodeChange}
          onDiscountPercentageChange={onDiscountPercentageChange}
          onCategoryChange={onCategoryChange}
          onExpiredChange={onExpiredChange}
          onSubmit={onSubmit}
        />
      </div>
    </section>
  );
}
