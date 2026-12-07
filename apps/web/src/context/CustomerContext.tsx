import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Customer, DiscountCoupon } from "@orders/shared";
import { MOCK_CUSTOMERS } from "../mock/customers";
import { validateAndNormalizeCoupon } from "../utils/coupons";
import {
  CUSTOMER_STORAGE_KEY,
  isCustomer,
  readStorage,
  removeStorage,
  writeStorage,
} from "../utils/storage";
import { CustomerContext } from "./customer-context";

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() =>
    readStorage<Customer | null>(CUSTOMER_STORAGE_KEY, null, isCustomer),
  );

  useEffect(() => {
    if (currentCustomer) {
      writeStorage(CUSTOMER_STORAGE_KEY, currentCustomer);
    } else {
      removeStorage(CUSTOMER_STORAGE_KEY);
    }
  }, [currentCustomer]);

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
      addCoupon: (coupon: DiscountCoupon) => {
        if (!currentCustomer) {
          return {
            ok: false as const,
            error: "Sign in to manage discount coupons.",
          };
        }

        const validation = validateAndNormalizeCoupon(
          currentCustomer.discountCoupons,
          coupon,
        );
        if (!validation.ok) {
          return validation;
        }

        setCurrentCustomer((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            discountCoupons: [...prev.discountCoupons, validation.coupon],
          };
        });

        return { ok: true as const };
      },
      toggleCouponExpired: (code: string) => {
        const normalizedCode = code.trim().toUpperCase();
        setCurrentCustomer((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            discountCoupons: prev.discountCoupons.map((coupon) =>
              coupon.code.toUpperCase() === normalizedCode
                ? { ...coupon, expired: !coupon.expired }
                : coupon,
            ),
          };
        });
      },
      removeCoupon: (code: string) => {
        const normalizedCode = code.trim().toUpperCase();
        setCurrentCustomer((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            discountCoupons: prev.discountCoupons.filter(
              (coupon) => coupon.code.toUpperCase() !== normalizedCode,
            ),
          };
        });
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
