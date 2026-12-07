import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Customer, DiscountCoupon } from "@orders/shared";
import { MOCK_CUSTOMERS } from "../mock/customers";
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

        const normalizedCode = coupon.code.trim().toUpperCase();
        if (!normalizedCode) {
          return {
            ok: false as const,
            error: "Coupon code is required.",
          };
        }

        const hasDuplicate = currentCustomer.discountCoupons.some(
          (existing) => existing.code.toUpperCase() === normalizedCode,
        );
        if (hasDuplicate) {
          return {
            ok: false as const,
            error: `Coupon "${normalizedCode}" already exists.`,
          };
        }

        if (
          !Number.isInteger(coupon.discountPercentage) ||
          coupon.discountPercentage < 1 ||
          coupon.discountPercentage > 100
        ) {
          return {
            ok: false as const,
            error: "Discount percentage must be a whole number between 1 and 100.",
          };
        }

        const newCoupon: DiscountCoupon = {
          code: normalizedCode,
          discountPercentage: coupon.discountPercentage,
          category: coupon.category,
          expired: coupon.expired,
        };

        setCurrentCustomer((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            discountCoupons: [...prev.discountCoupons, newCoupon],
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
