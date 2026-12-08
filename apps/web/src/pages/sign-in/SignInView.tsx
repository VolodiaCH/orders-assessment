import type { SubmitEvent } from "react";
import type { Customer } from "@orders/shared";

interface SignInViewProps {
  email: string;
  error: string | null;
  isSubmitting: boolean;
  availableCustomers: Customer[];
  isLoadingCustomers: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onQuickSignIn: (customerEmail: string) => void;
}

export function SignInView({
  email,
  error,
  isSubmitting,
  availableCustomers,
  isLoadingCustomers,
  onEmailChange,
  onSubmit,
  onQuickSignIn,
}: SignInViewProps) {
  return (
    <section className="mx-auto max-w-xl space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter an existing customer email to load their country, currency, and
          coupons.
        </p>

        <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label
              htmlFor="customer-email"
              className="block text-sm font-medium text-slate-700"
            >
              Customer email
            </label>
            <input
              id="customer-email"
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="oliver.bennett@example.co.uk"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Signing in…" : "Continue"}
          </button>
        </form>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Available test customers
        </h2>

        {isLoadingCustomers ? (
          <p className="mt-3 text-sm text-slate-600">Loading customers…</p>
        ) : availableCustomers.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            No customers are available right now.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {availableCustomers.map((customer) => (
              <div
                key={customer.id}
                className="flex flex-col justify-between gap-3 rounded border border-slate-200 p-3 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="text-sm font-medium text-slate-900">
                    {customer.name}{" "}
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-normal text-slate-700">
                      {customer.deliveryCountry} · {customer.orderCurrency}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">{customer.email}</div>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickSignIn(customer.email)}
                  disabled={isSubmitting}
                  className="shrink-0 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Use profile
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
