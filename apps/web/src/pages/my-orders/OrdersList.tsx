import { Link } from "react-router-dom";
import { formatMinorToCurrency, type Order } from "@orders/shared";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "../../components/OrderStatusBadges";
import { formatTimestamp } from "../../utils/format";

function getOrderItemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function OrdersTable({ orders }: { orders: Order[] }) {
  return (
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
                  <Link to={`/orders/${order.id}`} className="hover:underline">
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
                  <OrderStatusBadge status={order.orderStatus} />
                </td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={order.paymentStatus} />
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
  );
}

export function OrderMobileCard({ order }: { order: Order }) {
  const itemCount = getOrderItemCount(order);
  const formattedTotal = formatMinorToCurrency(
    order.pricing.totalMinor,
    order.pricing.currency,
  );

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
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
        <OrderStatusBadge status={order.orderStatus} />
        <PaymentStatusBadge status={order.paymentStatus} />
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
}
