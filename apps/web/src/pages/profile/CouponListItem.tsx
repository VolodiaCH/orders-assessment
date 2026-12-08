import type { DiscountCoupon } from "@orders/shared";
import { formatProductCategory } from "../../utils/format";

interface CouponListItemProps {
  coupon: DiscountCoupon;
  isPending: boolean;
  onToggleExpired: (code: string) => void;
  onRemove: (code: string) => void;
}

export function CouponListItem({
  coupon,
  isPending,
  onToggleExpired,
  onRemove,
}: CouponListItemProps) {
  return (
    <li className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold text-slate-900">
            {coupon.code}
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {coupon.discountPercentage}% off
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {formatProductCategory(coupon.category, "All categories")}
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
          disabled={isPending}
          onClick={() => onToggleExpired(coupon.code)}
          className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {coupon.expired ? "Mark active" : "Mark expired"}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onRemove(coupon.code)}
          className="cursor-pointer rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-red-300"
        >
          Remove
        </button>
      </div>
    </li>
  );
}
