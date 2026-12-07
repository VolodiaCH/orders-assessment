import type {
  Customer,
  DiscountCoupon,
  EmailNotificationStatus,
  Order,
  OrderItemInput,
  OrderItemSnapshot,
  OrderStatus,
  PaymentStatus,
  ProductCategory,
} from "@orders/shared";

export const CUSTOMER_STORAGE_KEY = "orders.web.customer";
export const CART_STORAGE_KEY = "orders.web.cart";
export const ORDERS_STORAGE_KEY = "orders.web.orders";

const VALID_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending_payment",
  "paid",
  "expired",
  "refunded",
];

const VALID_PAYMENT_STATUSES: readonly PaymentStatus[] = [
  "unpaid",
  "failed",
  "paid",
  "refunded",
];

const VALID_EMAIL_STATUSES: readonly EmailNotificationStatus[] = [
  "pending",
  "sent",
  "failed",
];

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

function isProductCategory(value: unknown): value is ProductCategory {
  return value === null || value === "furniture" || value === "electronics";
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
    isProductCategory(value.category)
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

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    VALID_ORDER_STATUSES.includes(value as OrderStatus)
  );
}

function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    VALID_PAYMENT_STATUSES.includes(value as PaymentStatus)
  );
}

function isEmailStatus(value: unknown): value is EmailNotificationStatus {
  return (
    typeof value === "string" &&
    VALID_EMAIL_STATUSES.includes(value as EmailNotificationStatus)
  );
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isOrderItemSnapshot(value: unknown): value is OrderItemSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.productId === "string" &&
    value.productId.length > 0 &&
    typeof value.productName === "string" &&
    isProductCategory(value.category) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    typeof value.unitPriceMinor === "number" &&
    Number.isInteger(value.unitPriceMinor) &&
    typeof value.lineSubtotalMinor === "number" &&
    Number.isInteger(value.lineSubtotalMinor) &&
    (value.outOfStockWarning === undefined ||
      typeof value.outOfStockWarning === "boolean")
  );
}

function isOrderPricing(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    (value.currency === "GBP" || value.currency === "EUR") &&
    (value.deliveryCountry === "GB" || value.deliveryCountry === "IE") &&
    typeof value.subtotalMinor === "number" &&
    typeof value.discountMinor === "number" &&
    typeof value.taxableAmountMinor === "number" &&
    typeof value.vatRatePercentage === "number" &&
    typeof value.vatMinor === "number" &&
    typeof value.totalMinor === "number"
  );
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
    isOrderStatus(value.orderStatus) &&
    isPaymentStatus(value.paymentStatus) &&
    (value.emailStatus === undefined || isEmailStatus(value.emailStatus)) &&
    isValidTimestamp(value.createdAt) &&
    isValidTimestamp(value.expiresAt) &&
    Array.isArray(value.items) &&
    value.items.every(isOrderItemSnapshot) &&
    isOrderPricing(value.pricing)
  );
}

export function isOrders(value: unknown): value is Order[] {
  return Array.isArray(value) && value.every(isOrder);
}
