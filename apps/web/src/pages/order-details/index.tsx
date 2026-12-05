import { useParams } from "react-router-dom";

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-slate-900">Order details</h1>
      <p className="text-sm text-slate-600">
        Order {id ? `#${id}` : ""} details coming soon.
      </p>
    </section>
  );
}
