import { Link } from "react-router-dom";
import {
  formatMinorToCurrency,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@orders/shared";

interface StatusBadgeMeta {
  label: string;
  className: string;
}

const ORDER_STATUS_META: Record<OrderStatus, StatusBadgeMeta> = {
  pending_payment: {
    label: "Pending payment",
    className: "bg-amber-100 text-amber-900",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-900",
  },
  expired: {
    label: "Expired",
    className: "bg-slate-200 text-slate-700",
  },
  refunded: {
    label: "Refunded",
    className: "bg-indigo-100 text-indigo-900",
  },
};

const PAYMENT_STATUS_META: Record<PaymentStatus, StatusBadgeMeta> = {
  unpaid: {
    label: "Unpaid",
    className: "bg-amber-100 text-amber-900",
  },
  failed: {
    label: "Failed",
    className: "bg-red-100 text-red-800",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-900",
  },
  refunded: {
    label: "Refunded",
    className: "bg-indigo-100 text-indigo-900",
  },
};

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

function getOrderItemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

function StatusBadge({ meta }: { meta: StatusBadgeMeta }) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

interface MyOrdersViewProps {
  orders: Order[];
  customerName: string;
  customerEmail: string;
}

export function MyOrdersView({
  orders,
  customerName,
  customerEmail,
}: MyOrdersViewProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">My orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Orders for {customerName} ({customerEmail}) · {orders.length}{" "}
            {orders.length === 1 ? "order" : "orders"}
          </p>
        </div>

        <Link
          to="/"
          className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse products
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            You haven&apos;t placed any orders yet.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Order ID
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Created
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Expires
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Items
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Order status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Payment status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Total
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((order) => {
                  const itemCount = getOrderItemCount(order);
                  const formattedTotal = formatMinorToCurrency(
                    order.pricing.totalMinor,
                    order.pricing.currency,
                  );

                  return (
                    <tr key={order.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                        <Link
                          to={`/orders/${order.id}`}
                          className="hover:underline"
                        >
                          {order.id}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatTimestamp(order.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatTimestamp(order.expiresAt)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {itemCount}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge meta={ORDER_STATUS_META[order.orderStatus]} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          meta={PAYMENT_STATUS_META[order.paymentStatus]}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                        {formattedTotal}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          to={`/orders/${order.id}`}
                          className="font-medium text-slate-900 underline hover:text-slate-700"
                        >
                          View details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {orders.map((order) => {
              const itemCount = getOrderItemCount(order);
              const formattedTotal = formatMinorToCurrency(
                order.pricing.totalMinor,
                order.pricing.currency,
              );

              return (
                <article
                  key={order.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Order ID
                      </p>
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-slate-900 hover:underline"
                      >
                        {order.id}
                      </Link>
                    </div>
                    <p className="text-base font-semibold text-slate-900">
                      {formattedTotal}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusBadge meta={ORDER_STATUS_META[order.orderStatus]} />
                    <StatusBadge
                      meta={PAYMENT_STATUS_META[order.paymentStatus]}
                    />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Created</dt>
                      <dd className="font-medium text-slate-800">
                        {formatTimestamp(order.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Expires</dt>
                      <dd className="font-medium text-slate-800">
                        {formatTimestamp(order.expiresAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Items</dt>
                      <dd className="font-medium text-slate-800">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </dd>
                    </div>
                    <div className="flex items-end justify-end">
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-semibold text-slate-900 underline hover:text-slate-700"
                      >
                        View details
                      </Link>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
