import { createContext } from "react";
import type { Customer, DiscountCoupon } from "@orders/shared";

export type CouponActionResult = { ok: true } | { ok: false; error: string };
export type SignInResult = { ok: true } | { ok: false; error: string };

export interface CustomerContextValue {
  customers: Customer[];
  isLoadingCustomers: boolean;
  customersError: string | null;
  currentCustomer: Customer | null;
  isSignedIn: boolean;
  signInByEmail: (email: string) => Promise<SignInResult>;
  signOut: () => void;
  addCoupon: (coupon: DiscountCoupon) => Promise<CouponActionResult>;
  toggleCouponExpired: (code: string) => Promise<CouponActionResult>;
  removeCoupon: (code: string) => Promise<CouponActionResult>;
}

export const CustomerContext = createContext<CustomerContextValue | null>(null);
