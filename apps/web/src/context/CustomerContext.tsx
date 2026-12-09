import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Customer, DiscountCoupon } from "@orders/shared";
import {
  createCustomerCoupon,
  deleteCustomerCoupon,
  fetchCustomers,
  updateCustomerCoupon,
} from "../api/customers";
import { validateAndNormalizeCoupon } from "../utils/coupons";
import { toErrorMessage } from "../utils/errors";
import {
  CUSTOMER_EMAIL_STORAGE_KEY,
  isStoredEmail,
  readStorage,
  removeStorage,
  writeStorage,
} from "../utils/storage";
import { CustomerContext, type CouponActionResult } from "./customer-context";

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
          setCustomersError(toErrorMessage(err, "Failed to load customers."));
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
      return { ok: false as const, error: toErrorMessage(err, "Sign-in failed.") };
    }
  }, []);

  const signOut = useCallback(() => {
    setCurrentCustomer(null);
    removeStorage(CUSTOMER_EMAIL_STORAGE_KEY);
  }, []);

  const addCoupon = useCallback(
    async (coupon: DiscountCoupon): Promise<CouponActionResult> => {
      if (!currentCustomer) {
        return {
          ok: false,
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

      try {
        const updatedCustomer = await createCustomerCoupon(currentCustomer.id, {
          code: validation.coupon.code,
          discountPercentage: validation.coupon.discountPercentage,
          category: validation.coupon.category,
          expired: validation.coupon.expired,
        });
        setCurrentCustomer(updatedCustomer);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, "Failed to add coupon.") };
      }
    },
    [currentCustomer],
  );

  const toggleCouponExpired = useCallback(
    async (code: string): Promise<CouponActionResult> => {
      if (!currentCustomer) {
        return {
          ok: false,
          error: "Sign in to manage discount coupons.",
        };
      }

      const existing = currentCustomer.discountCoupons.find(
        (coupon) => coupon.code.toUpperCase() === code.trim().toUpperCase(),
      );
      if (!existing) {
        return { ok: false, error: `Coupon "${code}" was not found.` };
      }

      try {
        const updatedCustomer = await updateCustomerCoupon(
          currentCustomer.id,
          existing.code,
          !existing.expired,
        );
        setCurrentCustomer(updatedCustomer);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, "Failed to update coupon.") };
      }
    },
    [currentCustomer],
  );

  const removeCoupon = useCallback(
    async (code: string): Promise<CouponActionResult> => {
      if (!currentCustomer) {
        return {
          ok: false,
          error: "Sign in to manage discount coupons.",
        };
      }

      try {
        const updatedCustomer = await deleteCustomerCoupon(currentCustomer.id, code);
        setCurrentCustomer(updatedCustomer);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, "Failed to remove coupon.") };
      }
    },
    [currentCustomer],
  );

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
