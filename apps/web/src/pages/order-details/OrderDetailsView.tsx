import { Link } from "react-router-dom";
import {
  formatMinorToCurrency,
  type Order,
  type PaymentSimulationOutcome,
  type ProductCategory,
} from "@orders/shared";
import { OrderPricingBreakdown } from "./OrderPricingBreakdown";
import { OrderStatusBadges } from "./OrderStatusBadges";

export type OrderDetailsPageState =
  | { status: "loading" }
  | { status: "unauthorized" }
  | { status: "not_found"; orderId?: string }
  | { status: "forbidden"; orderId: string }
  | { status: "ready"; order: Order };

export interface OrderActionFeedback {
  kind: "success" | "warning" | "error";
  message: string;
}

interface OrderDetailsViewProps {
  state: OrderDetailsPageState;
  feedback: OrderActionFeedback | null;
  onSimulatePayment: (outcome: PaymentSimulationOutcome) => void;
  onRequestRefund: () => void;
}

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return TIMESTAMP_FORMATTER.format(date);
}

function formatCategory(category: ProductCategory): string {
  if (!category) {
    return "General";
  }

  return category.charAt(0).toUpperCase() + category.slice(1);
}

const FEEDBACK_STYLES: Record<OrderActionFeedback["kind"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-900",
};

export function OrderDetailsView({
  state,
  feedback,
  onSimulatePayment,
  onRequestRefund,
}: OrderDetailsViewProps) {
  if (state.status === "loading") {
    return (
      <section className="space-y-4">
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-600">Loading order details...</p>
        </div>
      </section>
    );
  }

  if (state.status === "unauthorized") {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-2xs">
        <h1 className="text-xl font-semibold text-slate-900">
          Sign in required
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Please sign in with your customer account to view order details.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/sign-in"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Sign in
          </Link>
          <Link
            to="/"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  if (state.status === "not_found") {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-2xs">
        <h1 className="text-xl font-semibold text-slate-900">Order not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          {state.orderId
            ? `No order was found with ID "${state.orderId}".`
            : "No order ID was specified."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/my-orders"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Back to my orders
          </Link>
          <Link
            to="/"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  if (state.status === "forbidden") {
    return (
      <section className="rounded-lg border border-red-200 bg-white p-6 shadow-2xs">
        <h1 className="text-xl font-semibold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          Order <span className="font-mono font-medium">{state.orderId}</span>{" "}
          belongs to a different customer account.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/my-orders"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            View my orders
          </Link>
          <Link
            to="/"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  const { order } = state;
  const { currency } = order.pricing;
  const isPendingPayment = order.orderStatus === "pending_payment";
  const isPaid = order.orderStatus === "paid";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/my-orders"
            className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
          >
            ← Back to my orders
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">
            Order details
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-600">{order.id}</p>
        </div>

        <OrderStatusBadges
          orderStatus={order.orderStatus}
          paymentStatus={order.paymentStatus}
          emailStatus={order.emailStatus}
        />
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${FEEDBACK_STYLES[feedback.kind]}`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-base font-semibold text-slate-900">
              Order & customer information
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Customer name
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {order.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Customer email
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {order.customerEmail}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Created at
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatTimestamp(order.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Expires at
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatTimestamp(order.expiresAt)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Line items
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Product
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Qty
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Unit price
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">
                          {item.productName}
                        </div>
                        {item.outOfStockWarning ? (
                          <span className="mt-1 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                            Out-of-stock warning (backorder)
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                        {formatCategory(item.category)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                        {formatMinorToCurrency(item.unitPriceMinor, currency)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                        {formatMinorToCurrency(item.lineSubtotalMinor, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <OrderPricingBreakdown
            pricing={order.pricing}
            appliedCouponCode={order.appliedCouponCode}
          />

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-base font-semibold text-slate-900">Actions</h2>

            {isPendingPayment ? (
              <div className="mt-3 space-y-2.5">
                <p className="text-xs text-slate-600">
                  This order is awaiting payment before it expires.
                </p>
                <button
                  type="button"
                  onClick={() => onSimulatePayment("success")}
                  className="w-full cursor-pointer rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
                >
                  Simulate Successful Payment
                </button>
                <button
                  type="button"
                  onClick={() => onSimulatePayment("failed")}
                  className="w-full cursor-pointer rounded border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                >
                  Simulate Failed Payment
                </button>
              </div>
            ) : null}

            {isPaid ? (
              <div className="mt-3 space-y-2.5">
                <p className="text-xs text-slate-600">
                  Payment has been completed. You can request a full refund for
                  this order.
                </p>
                <button
                  type="button"
                  onClick={onRequestRefund}
                  className="w-full cursor-pointer rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                >
                  Request Full Refund
                </button>
              </div>
            ) : null}

            {!isPendingPayment && !isPaid ? (
              <p className="mt-2 text-sm text-slate-600">
                No payment or refund actions are available because this order is{" "}
                <span className="font-medium text-slate-900">
                  {order.orderStatus}
                </span>
                .
              </p>
            ) : null}
          </section>
        </aside>
      </div>
    </section>
  );
}
