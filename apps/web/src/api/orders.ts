import type {
  Order,
  OrderItemInput,
  PaymentSimulationOutcome,
} from "@orders/shared";
import { apiRequest } from "./client";

export interface CreateOrderRequestInput {
  customerEmail: string;
  items: readonly OrderItemInput[];
  couponCode?: string | null;
}

export function createOrder(input: CreateOrderRequestInput): Promise<Order> {
  return apiRequest<Order>("/orders", {
    method: "POST",
    body: JSON.stringify({
      customerEmail: input.customerEmail,
      items: input.items,
      ...(input.couponCode ? { couponCode: input.couponCode } : {}),
    }),
  });
}

export function fetchOrders(filter: { customerEmail: string }): Promise<Order[]> {
  const params = new URLSearchParams({ customerEmail: filter.customerEmail });
  return apiRequest<Order[]>(`/orders?${params.toString()}`);
}

export function fetchOrderById(orderId: string): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`);
}

export function payOrder(
  orderId: string,
  outcome: PaymentSimulationOutcome,
): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/pay`, {
    method: "POST",
    body: JSON.stringify({ outcome }),
  });
}

export function refundOrder(orderId: string): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/refund`, {
    method: "POST",
  });
}
