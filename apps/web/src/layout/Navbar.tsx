import { NavLink } from "react-router-dom";
import { useCustomer } from "../hooks/use-customer";

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  [
    "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors",
    isActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100",
  ].join(" ");

const authButtonClass =
  "rounded px-3 py-1.5 text-sm font-medium transition-colors";

interface NavbarProps {
  cartItemCount?: number;
}

export function Navbar({ cartItemCount = 0 }: NavbarProps) {
  const { isSignedIn, signOut } = useCustomer();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-4">
          <nav aria-label="Main navigation" className="flex items-center gap-1">
            <NavLink to="/" end className={navItemClass}>
              Products
            </NavLink>

            {isSignedIn && (
              <NavLink to="/my-orders" end className={navItemClass}>
                My orders
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <NavLink to="/cart" end className={navItemClass}>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
              />
            </svg>
            <span>Cart</span>
            {cartItemCount > 0 && (
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-xs font-semibold leading-none text-slate-900">
                {cartItemCount}
              </span>
            )}
          </NavLink>

          {isSignedIn ? (
            <>
              <NavLink to="/profile" end className={navItemClass}>
                Profile
              </NavLink>

              <button
                type="button"
                onClick={signOut}
                className={`${authButtonClass} cursor-pointer border border-slate-300 text-slate-700 hover:bg-slate-50`}
              >
                Sign out
              </button>
            </>
          ) : (
            <NavLink
              to="/sign-in"
              end
              className={({ isActive }) =>
                [
                  authButtonClass,
                  isActive
                    ? "bg-slate-700 text-white"
                    : "bg-slate-900 text-white hover:bg-slate-800",
                ].join(" ")
              }
            >
              Sign in
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
