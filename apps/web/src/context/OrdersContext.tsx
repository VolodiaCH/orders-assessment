import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  calculateOrderPricing,
  getProductStockStatus,
  type Order,
  type OrderItemSnapshot,
  type PaymentSimulationOutcome,
} from "@orders/shared";
import { MOCK_PRODUCTS } from "../mock/catalog";
import { buildPricedCartLines } from "../utils/cart-lines";
import {
  ORDERS_STORAGE_KEY,
  isOrders,
  readStorage,
  writeStorage,
} from "../utils/storage";
import {
  OrdersContext,
  type CreateOrderInput,
  type OrderActionResult,
} from "./orders-context";

const ORDER_EXPIRATION_MS = 10 * 60 * 1000;

function expireOrderIfNeeded(order: Order, nowMs: number): Order {
  if (
    order.orderStatus === "pending_payment" &&
    new Date(order.expiresAt).getTime() <= nowMs
  ) {
    return { ...order, orderStatus: "expired" };
  }
  return order;
}

function applyPaymentTransition(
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

function applyRefundTransition(order: Order): Order {
  if (order.orderStatus !== "paid" || order.paymentStatus !== "paid") {
    return order;
  }

  return {
    ...order,
    orderStatus: "refunded",
    paymentStatus: "refunded",
  };
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(() => {
    const nowMs = Date.now();
    return readStorage<Order[]>(ORDERS_STORAGE_KEY, [], isOrders).map((order) =>
      expireOrderIfNeeded(order, nowMs),
    );
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    writeStorage(ORDERS_STORAGE_KEY, orders);
  }, [orders]);

  useEffect(() => {
    const pendingExpirations = orders
      .filter((order) => order.orderStatus === "pending_payment")
      .map((order) => new Date(order.expiresAt).getTime())
      .filter((ms) => Number.isFinite(ms));

    if (pendingExpirations.length === 0) {
      return;
    }

    const nextExpirationMs = Math.min(...pendingExpirations);
    const delayMs = Math.max(0, nextExpirationMs - Date.now());

    const timerId = window.setTimeout(() => {
      const currentNowMs = Date.now();
      setNowMs(currentNowMs);
      setOrders((prev) =>
        prev.map((order) => expireOrderIfNeeded(order, currentNowMs)),
      );
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [orders]);

  const value = useMemo(() => {
    const normalizedOrders = orders.map((order) =>
      expireOrderIfNeeded(order, nowMs),
    );

    const createOrder = ({
      customer,
      items,
      coupon = null,
    }: CreateOrderInput): Order => {
      if (items.length === 0) {
        throw new Error("Cannot create an order with no items.");
      }

      if (coupon?.expired) {
        throw new Error("Cannot apply an expired discount coupon.");
      }

      const currency = customer.orderCurrency;
      const deliveryCountry = customer.deliveryCountry;

      const pricedLines = buildPricedCartLines(items, MOCK_PRODUCTS, currency);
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

      const newOrder: Order = {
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

      setOrders((prev) => [newOrder, ...prev]);
      return newOrder;
    };

    const getOrdersByCustomerEmail = (email: string): Order[] => {
      const normalizedEmail = email.trim().toLowerCase();
      return normalizedOrders.filter(
        (order) => order.customerEmail.toLowerCase() === normalizedEmail,
      );
    };

    const getOrderById = (orderId: string): Order | undefined =>
      normalizedOrders.find((order) => order.id === orderId);

    const simulatePayment = (
      orderId: string,
      outcome: PaymentSimulationOutcome,
    ): OrderActionResult => {
      const actionNowMs = Date.now();
      const rawTarget = orders.find((order) => order.id === orderId);
      if (!rawTarget) {
        return { ok: false, error: "Order not found." };
      }

      if (rawTarget.orderStatus !== "pending_payment") {
        return {
          ok: false,
          error: `Cannot process payment for an order with status "${rawTarget.orderStatus}".`,
        };
      }

      const transitioned = applyPaymentTransition(
        rawTarget,
        outcome,
        actionNowMs,
      );
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? applyPaymentTransition(order, outcome, actionNowMs)
            : order,
        ),
      );

      if (transitioned.orderStatus === "expired") {
        return {
          ok: false,
          error: "Order has expired and can no longer be paid.",
        };
      }

      return { ok: true, order: transitioned };
    };

    const requestRefund = (orderId: string): OrderActionResult => {
      const target = normalizedOrders.find((order) => order.id === orderId);
      if (!target) {
        return { ok: false, error: "Order not found." };
      }

      if (target.orderStatus !== "paid" || target.paymentStatus !== "paid") {
        return {
          ok: false,
          error: "Only paid orders can be refunded.",
        };
      }

      const refundedOrder = applyRefundTransition(target);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? applyRefundTransition(order) : order,
        ),
      );
      return { ok: true, order: refundedOrder };
    };

    return {
      orders: normalizedOrders,
      createOrder,
      getOrdersByCustomerEmail,
      getOrderById,
      simulatePayment,
      requestRefund,
    };
  }, [orders, nowMs]);

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
}
