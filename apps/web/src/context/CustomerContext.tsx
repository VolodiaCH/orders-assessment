import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Customer, DiscountCoupon } from "@orders/shared";
import { fetchCustomers } from "../api/customers";
import { validateAndNormalizeCoupon } from "../utils/coupons";
import {
  CUSTOMER_EMAIL_STORAGE_KEY,
  isStoredEmail,
  readStorage,
  removeStorage,
  writeStorage,
} from "../utils/storage";
import { CustomerContext } from "./customer-context";

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Failed to load customers.";
}

function findCustomerByEmail(
  customers: readonly Customer[],
  email: string,
): Customer | undefined {
  const normalizedEmail = email.trim().toLowerCase();
  return customers.find(
    (customer) => customer.email.toLowerCase() === normalizedEmail,
  );
}

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [customersError, setCustomersError] = useState<string | null>(null);
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    let isActive = true;

    fetchCustomers()
      .then((loadedCustomers) => {
        if (!isActive) {
          return;
        }

        setCustomers(loadedCustomers);
        setCustomersError(null);

        const storedEmail = readStorage<string | null>(
          CUSTOMER_EMAIL_STORAGE_KEY,
          null,
          isStoredEmail,
        );
        if (!storedEmail) {
          return;
        }

        const found = findCustomerByEmail(loadedCustomers, storedEmail);
        if (found) {
          setCurrentCustomer(found);
        } else {
          removeStorage(CUSTOMER_EMAIL_STORAGE_KEY);
        }
      })
      .catch((err: unknown) => {
        if (isActive) {
          setCustomersError(toErrorMessage(err));
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingCustomers(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const signInByEmail = useCallback(async (email: string) => {
    try {
      const freshCustomers = await fetchCustomers();
      setCustomers(freshCustomers);
      setCustomersError(null);

      const found = findCustomerByEmail(freshCustomers, email);
      if (!found) {
        return {
          ok: false as const,
          error: "Customer with this email was not found.",
        };
      }

      setCurrentCustomer(found);
      writeStorage(CUSTOMER_EMAIL_STORAGE_KEY, found.email);
      return { ok: true as const };
    } catch (err) {
      return { ok: false as const, error: toErrorMessage(err) };
    }
  }, []);

  const signOut = useCallback(() => {
    setCurrentCustomer(null);
    removeStorage(CUSTOMER_EMAIL_STORAGE_KEY);
  }, []);

  const addCoupon = useCallback(
    (coupon: DiscountCoupon) => {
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
    [currentCustomer],
  );

  const toggleCouponExpired = useCallback((code: string) => {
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
  }, []);

  const removeCoupon = useCallback((code: string) => {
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
  }, []);

  const value = useMemo(
    () => ({
      customers,
      isLoadingCustomers,
      customersError,
      currentCustomer,
      isSignedIn: Boolean(currentCustomer),
      signInByEmail,
      signOut,
      addCoupon,
      toggleCouponExpired,
      removeCoupon,
    }),
    [
      customers,
      isLoadingCustomers,
      customersError,
      currentCustomer,
      signInByEmail,
      signOut,
      addCoupon,
      toggleCouponExpired,
      removeCoupon,
    ],
  );

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
}
