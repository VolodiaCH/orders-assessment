import { Outlet } from "react-router-dom";
import { useCart } from "../hooks/use-cart";
import { Navbar } from "./Navbar";

export default function Layout() {
  const { totalItemCount } = useCart();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar cartItemCount={totalItemCount} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
