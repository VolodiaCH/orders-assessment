import { createContext } from "react";
import type { Order, OrderItemInput, PaymentSimulationOutcome } from "@orders/shared";

export interface CreateOrderInput {
  customerEmail: string;
  items: readonly OrderItemInput[];
  couponCode?: string | null;
}

export type OrderActionResult =
  | { ok: true; order: Order }
  | { ok: false; error: string };

export interface OrdersContextValue {
  createOrder: (input: CreateOrderInput) => Promise<OrderActionResult>;
  fetchOrdersByCustomerEmail: (email: string) => Promise<Order[]>;
  fetchOrderById: (orderId: string) => Promise<Order | null>;
  simulatePayment: (
    orderId: string,
    outcome: PaymentSimulationOutcome,
  ) => Promise<OrderActionResult>;
  requestRefund: (orderId: string) => Promise<OrderActionResult>;
}

export const OrdersContext = createContext<OrdersContextValue | null>(null);
