import type { OrderItemInput } from "@orders/shared";

export const CUSTOMER_EMAIL_STORAGE_KEY = "orders.web.customer-email";
export const CART_STORAGE_KEY = "orders.web.cart";

/**
 * Safely reads and JSON-parses a value from localStorage.
 * Returns `fallback` if storage is unavailable, empty, corrupted, or fails validation.
 */
export function readStorage<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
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
    if (!isValid(parsed)) {
      return fallback;
    }

    return parsed;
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

export function isStoredEmail(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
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
