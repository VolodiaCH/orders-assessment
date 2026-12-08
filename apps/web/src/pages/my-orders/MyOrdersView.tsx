import { Link } from "react-router-dom";
import type { Order } from "@orders/shared";
import { OrderMobileCard, OrdersTable } from "./OrdersList";

interface MyOrdersViewProps {
  orders: Order[];
  customerName: string;
  customerEmail: string;
  isLoading: boolean;
  error: string | null;
}

export function MyOrdersView({
  orders,
  customerName,
  customerEmail,
  isLoading,
  error,
}: MyOrdersViewProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">My orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Orders for {customerName} ({customerEmail})
            {!isLoading && !error
              ? ` · ${orders.length} ${orders.length === 1 ? "order" : "orders"}`
              : null}
          </p>
        </div>

        <Link
          to="/"
          className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse products
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load your orders: {error}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading your orders…
        </div>
      ) : error ? null : orders.length === 0 ? (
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
          <OrdersTable orders={orders} />
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <OrderMobileCard key={order.id} order={order} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
