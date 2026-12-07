import type { Customer, DiscountCoupon, Order, OrderItemInput } from "@orders/shared";

export const CUSTOMER_STORAGE_KEY = "orders.web.customer";
export const CART_STORAGE_KEY = "orders.web.cart";
export const ORDERS_STORAGE_KEY = "orders.web.orders";

/**
 * Safely reads and JSON-parses a value from localStorage.
 * Returns `fallback` if storage is unavailable, empty, corrupted, or fails validation.
 */
export function readStorage<T>(
  key: string,
  fallback: T,
  isValid?: (value: unknown) => value is T,
): T {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }

    const parsed: unknown = JSON.parse(raw);
    if (isValid && !isValid(parsed)) {
      return fallback;
    }

    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and writes a value to localStorage.
 */
export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or access errors (e.g., private browsing mode).
  }
}

/**
 * Safely removes a key from localStorage.
 */
export function removeStorage(key: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDiscountCoupon(value: unknown): value is DiscountCoupon {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.code === "string" &&
    typeof value.expired === "boolean" &&
    typeof value.discountPercentage === "number" &&
    Number.isFinite(value.discountPercentage) &&
    (value.category === null ||
      value.category === "furniture" ||
      value.category === "electronics")
  );
}

export function isCustomer(value: unknown): value is Customer {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    (value.deliveryCountry === "GB" || value.deliveryCountry === "IE") &&
    (value.orderCurrency === "GBP" || value.orderCurrency === "EUR") &&
    typeof value.completedOrdersCount === "number" &&
    typeof value.abandonedOrdersCount === "number" &&
    Array.isArray(value.discountCoupons) &&
    value.discountCoupons.every(isDiscountCoupon)
  );
}

function isCartItem(value: unknown): value is OrderItemInput {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.productId === "string" &&
    value.productId.length > 0 &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
  );
}

export function isCartItems(value: unknown): value is OrderItemInput[] {
  return Array.isArray(value) && value.every(isCartItem);
}

export function isOrder(value: unknown): value is Order {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.customerId === "string" &&
    typeof value.customerEmail === "string" &&
    typeof value.customerName === "string" &&
    typeof value.orderStatus === "string" &&
    typeof value.paymentStatus === "string" &&
    typeof value.createdAt === "string" &&
    typeof value.expiresAt === "string" &&
    Array.isArray(value.items) &&
    isRecord(value.pricing)
  );
}

export function isOrders(value: unknown): value is Order[] {
  return Array.isArray(value) && value.every(isOrder);
}
