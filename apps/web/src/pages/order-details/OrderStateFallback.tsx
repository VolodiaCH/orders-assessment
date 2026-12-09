import { Link } from "react-router-dom";
import type { Order } from "@orders/shared";

export type OrderDetailsPageState =
  | { status: "loading" }
  | { status: "unauthorized" }
  | { status: "not_found"; orderId?: string }
  | { status: "forbidden"; orderId: string }
  | { status: "error"; message: string }
  | { status: "ready"; order: Order };

type FallbackState = Exclude<OrderDetailsPageState, { status: "ready" }>;

export function OrderStateFallback({ state }: { state: FallbackState }) {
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

  if (state.status === "error") {
    return (
      <section className="rounded-lg border border-red-200 bg-white p-6 shadow-2xs">
        <h1 className="text-xl font-semibold text-slate-900">
          Could not load order
        </h1>
        <p className="mt-2 text-sm text-slate-600">{state.message}</p>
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
