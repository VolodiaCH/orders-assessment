import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-600">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="inline-block rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
      >
        Back to products
      </Link>
    </section>
  );
}
