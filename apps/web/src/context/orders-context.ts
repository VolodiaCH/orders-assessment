import { createContext } from "react";
import type { Order, PaymentSimulationOutcome } from "@orders/shared";
import type { CreateOrderRequestInput } from "../api/orders";
import type { ActionResult } from "../utils/result";

export type CreateOrderInput = CreateOrderRequestInput;

export type OrderActionResult = ActionResult<{ order: Order }>;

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
