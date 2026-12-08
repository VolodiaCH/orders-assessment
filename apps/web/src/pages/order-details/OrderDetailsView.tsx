import { Link } from "react-router-dom";
import type { PaymentSimulationOutcome } from "@orders/shared";
import { OrderStatusBadges } from "../../components/OrderStatusBadges";
import { formatTimestamp } from "../../utils/format";
import { OrderActionsCard } from "./OrderActionsCard";
import { OrderLineItemsTable } from "./OrderLineItemsTable";
import { OrderPricingBreakdown } from "./OrderPricingBreakdown";
import {
  OrderStateFallback,
  type OrderDetailsPageState,
} from "./OrderStateFallback";

export type { OrderDetailsPageState } from "./OrderStateFallback";

export interface OrderActionFeedback {
  kind: "success" | "warning" | "error";
  message: string;
}

interface OrderDetailsViewProps {
  state: OrderDetailsPageState;
  feedback: OrderActionFeedback | null;
  isActionPending: boolean;
  onSimulatePayment: (outcome: PaymentSimulationOutcome) => void;
  onRequestRefund: () => void;
}

const FEEDBACK_STYLES: Record<OrderActionFeedback["kind"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-900",
};

export function OrderDetailsView({
  state,
  feedback,
  isActionPending,
  onSimulatePayment,
  onRequestRefund,
}: OrderDetailsViewProps) {
  if (state.status !== "ready") {
    return <OrderStateFallback state={state} />;
  }

  const { order } = state;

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

          <OrderLineItemsTable
            items={order.items}
            currency={order.pricing.currency}
          />
        </div>

        <aside className="space-y-6">
          <OrderPricingBreakdown
            pricing={order.pricing}
            appliedCouponCode={order.appliedCouponCode}
          />

          <OrderActionsCard
            orderStatus={order.orderStatus}
            isActionPending={isActionPending}
            onSimulatePayment={onSimulatePayment}
            onRequestRefund={onRequestRefund}
          />
        </aside>
      </div>
    </section>
  );
}
