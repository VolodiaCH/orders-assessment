import { createContext } from "react";
import type { Customer } from "@orders/shared";

export interface CustomerContextValue {
  currentCustomer: Customer | null;
  isSignedIn: boolean;
  signInByEmail: (email: string) => { ok: true } | { ok: false; error: string };
  signOut: () => void;
}

export const CustomerContext = createContext<CustomerContextValue | null>(null);
