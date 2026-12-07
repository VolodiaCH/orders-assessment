import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Order, PaymentSimulationOutcome } from "@orders/shared";
import { MOCK_PRODUCTS } from "../mock/catalog";
import {
  applyPaymentTransition,
  applyRefundTransition,
  buildNewOrderSnapshot,
  expireOrderIfNeeded,
} from "../utils/order-transitions";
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
      const newOrder = buildNewOrderSnapshot({
        customer,
        items,
        catalog: MOCK_PRODUCTS,
        coupon,
      });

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
