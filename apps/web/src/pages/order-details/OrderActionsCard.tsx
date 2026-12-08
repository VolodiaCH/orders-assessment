import type { OrderStatus, PaymentSimulationOutcome } from "@orders/shared";

interface OrderActionsCardProps {
  orderStatus: OrderStatus;
  isActionPending: boolean;
  onSimulatePayment: (outcome: PaymentSimulationOutcome) => void;
  onRequestRefund: () => void;
}

export function OrderActionsCard({
  orderStatus,
  isActionPending,
  onSimulatePayment,
  onRequestRefund,
}: OrderActionsCardProps) {
  const isPendingPayment = orderStatus === "pending_payment";
  const isPaid = orderStatus === "paid";

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
      <h2 className="text-base font-semibold text-slate-900">Actions</h2>

      {isPendingPayment ? (
        <div className="mt-3 space-y-2.5">
          <p className="text-xs text-slate-600">
            This order is awaiting payment before it expires.
          </p>
          <button
            type="button"
            disabled={isActionPending}
            onClick={() => onSimulatePayment("success")}
            className="w-full cursor-pointer rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Simulate Successful Payment
          </button>
          <button
            type="button"
            disabled={isActionPending}
            onClick={() => onSimulatePayment("failed")}
            className="w-full cursor-pointer rounded border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
          >
            Simulate Failed Payment
          </button>
        </div>
      ) : null}

      {isPaid ? (
        <div className="mt-3 space-y-2.5">
          <p className="text-xs text-slate-600">
            Payment has been completed. You can request a full refund for this
            order.
          </p>
          <button
            type="button"
            disabled={isActionPending}
            onClick={onRequestRefund}
            className="w-full cursor-pointer rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Request Full Refund
          </button>
        </div>
      ) : null}

      {!isPendingPayment && !isPaid ? (
        <p className="mt-2 text-sm text-slate-600">
          No payment or refund actions are available because this order is{" "}
          <span className="font-medium text-slate-900">{orderStatus}</span>.
        </p>
      ) : null}
    </section>
  );
}
