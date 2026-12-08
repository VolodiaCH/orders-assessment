import { createContext } from "react";
import type {
  Customer,
  DiscountCoupon,
  Order,
  OrderItemInput,
  PaymentSimulationOutcome,
  Product,
} from "@orders/shared";

export interface CreateOrderInput {
  customer: Customer;
  items: readonly OrderItemInput[];
  catalog: readonly Product[];
  coupon?: DiscountCoupon | null;
}

export type OrderActionResult =
  | { ok: true; order: Order }
  | { ok: false; error: string };

export interface OrdersContextValue {
  orders: Order[];
  createOrder: (input: CreateOrderInput) => Order;
  getOrdersByCustomerEmail: (email: string) => Order[];
  getOrderById: (orderId: string) => Order | undefined;
  simulatePayment: (
    orderId: string,
    outcome: PaymentSimulationOutcome,
  ) => OrderActionResult;
  requestRefund: (orderId: string) => OrderActionResult;
}

export const OrdersContext = createContext<OrdersContextValue | null>(null);
