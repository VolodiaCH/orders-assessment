interface OrderDetailsViewProps {
  orderId?: string;
}

export function OrderDetailsView({ orderId }: OrderDetailsViewProps) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-slate-900">Order details</h1>
      <p className="text-sm text-slate-600">
        Order {orderId ? `#${orderId}` : ""} details coming soon.
      </p>
    </section>
  );
}
