import { Link } from "react-router-dom";
import type { Order } from "@orders/shared";
import { OrderMobileCard, OrdersTable } from "./OrdersList";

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
