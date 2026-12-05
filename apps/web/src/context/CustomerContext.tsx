import { useMemo, useState, type ReactNode } from "react";
import type { Customer } from "@orders/shared";
import { MOCK_CUSTOMERS } from "../mock/customers";
import { CustomerContext } from "./customer-context";

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);

  const value = useMemo(
    () => ({
      currentCustomer,
      isSignedIn: Boolean(currentCustomer),
      signInByEmail: (email: string) => {
        const normalizedEmail = email.trim().toLowerCase();
        const foundCustomer = MOCK_CUSTOMERS.find(
          (customer) => customer.email.toLowerCase() === normalizedEmail,
        );

        if (!foundCustomer) {
          return {
            ok: false as const,
            error: "Customer with this email was not found.",
          };
        }

        setCurrentCustomer(foundCustomer);
        return { ok: true as const };
      },
      signOut: () => {
        setCurrentCustomer(null);
      },
    }),
    [currentCustomer],
  );

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
}
