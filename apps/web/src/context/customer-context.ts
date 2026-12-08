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
  addCoupon: (coupon: DiscountCoupon) => CouponActionResult;
  toggleCouponExpired: (code: string) => void;
  removeCoupon: (code: string) => void;
}

export const CustomerContext = createContext<CustomerContextValue | null>(null);
