import {
  calculateOrderPricing,
  getProductStockStatus,
  type Customer,
  type DiscountCoupon,
  type Order,
  type OrderItemInput,
  type OrderItemSnapshot,
  type PaymentSimulationOutcome,
  type Product,
} from "@orders/shared";
import { buildPricedCartLines } from "./cart-lines";

export const ORDER_EXPIRATION_MS = 10 * 60 * 1000;

export function expireOrderIfNeeded(order: Order, nowMs: number): Order {
  if (order.orderStatus !== "pending_payment") {
    return order;
  }

  const expiresAtMs = new Date(order.expiresAt).getTime();
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
    return { ...order, orderStatus: "expired" };
  }

  return order;
}

export function applyPaymentTransition(
  order: Order,
  outcome: PaymentSimulationOutcome,
  nowMs: number,
): Order {
  const current = expireOrderIfNeeded(order, nowMs);
  if (current.orderStatus !== "pending_payment") {
    return current;
  }

  return outcome === "success"
    ? {
        ...current,
        orderStatus: "paid",
        paymentStatus: "paid",
        emailStatus: "sent",
      }
    : {
        ...current,
        orderStatus: "pending_payment",
        paymentStatus: "failed",
      };
}

export function applyRefundTransition(order: Order): Order {
  if (order.orderStatus !== "paid" || order.paymentStatus !== "paid") {
    return order;
  }

  return {
    ...order,
    orderStatus: "refunded",
    paymentStatus: "refunded",
  };
}

export function buildNewOrderSnapshot({
  customer,
  items,
  catalog,
  coupon = null,
}: {
  customer: Customer;
  items: readonly OrderItemInput[];
  catalog: readonly Product[];
  coupon?: DiscountCoupon | null;
}): Order {
  if (items.length === 0) {
    throw new Error("Cannot create an order with no items.");
  }

  if (coupon?.expired) {
    throw new Error("Cannot apply an expired discount coupon.");
  }

  const currency = customer.orderCurrency;
  const deliveryCountry = customer.deliveryCountry;

  const pricedLines = buildPricedCartLines(items, catalog, currency);
  if (pricedLines.length !== items.length) {
    throw new Error("One or more cart items reference an unknown product.");
  }

  const orderItems: OrderItemSnapshot[] = pricedLines.map((line) => {
    if (line.unitPriceMinor === null || line.lineSubtotalMinor === null) {
      throw new Error(
        `Product "${line.product.name}" does not have a price in ${currency}.`,
      );
    }

    const stockStatus = getProductStockStatus(line.product, line.quantity);
    if (stockStatus.isBlockingStock) {
      throw new Error(
        `Product "${line.product.name}" does not have sufficient stock.`,
      );
    }

    return {
      productId: line.product.id,
      productName: line.product.name,
      category: line.product.category,
      quantity: line.quantity,
      unitPriceMinor: line.unitPriceMinor,
      lineSubtotalMinor: line.lineSubtotalMinor,
      outOfStockWarning: stockStatus.isBackorder,
    };
  });

  const pricing = calculateOrderPricing(
    pricedLines,
    currency,
    deliveryCountry,
    coupon,
  );

  const now = new Date();
  const expiresAt = new Date(now.getTime() + ORDER_EXPIRATION_MS);

  return {
    id: `ord-${crypto.randomUUID()}`,
    customerId: customer.id,
    customerEmail: customer.email,
    customerName: customer.name,
    appliedCouponCode:
      pricing.discountMinor > 0 && coupon ? coupon.code : null,
    items: orderItems,
    pricing,
    orderStatus: "pending_payment",
    paymentStatus: "unpaid",
    emailStatus: "pending",
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}
