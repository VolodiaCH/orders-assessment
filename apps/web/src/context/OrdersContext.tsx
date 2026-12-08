import { useMemo, type ReactNode } from "react";
import { ApiRequestError } from "../api/client";
import {
  createOrder as createOrderRequest,
  fetchOrderById as fetchOrderByIdRequest,
  fetchOrders,
  payOrder,
  refundOrder as refundOrderRequest,
} from "../api/orders";
import {
  OrdersContext,
  type CreateOrderInput,
  type OrderActionResult,
} from "./orders-context";

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const value = useMemo(() => {
    const createOrder = async (input: CreateOrderInput): Promise<OrderActionResult> => {
      try {
        const order = await createOrderRequest(input);
        return { ok: true, order };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err) };
      }
    };

    const fetchOrdersByCustomerEmail = (email: string) => fetchOrders({ customerEmail: email });

    const fetchOrderById = async (orderId: string) => {
      try {
        return await fetchOrderByIdRequest(orderId);
      } catch (err) {
        if (err instanceof ApiRequestError && err.code === "ORDER_NOT_FOUND") {
          return null;
        }
        throw err;
      }
    };

    const simulatePayment = async (
      orderId: string,
      outcome: Parameters<typeof payOrder>[1],
    ): Promise<OrderActionResult> => {
      try {
        const order = await payOrder(orderId, outcome);
        return { ok: true, order };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err) };
      }
    };

    const requestRefund = async (orderId: string): Promise<OrderActionResult> => {
      try {
        const order = await refundOrderRequest(orderId);
        return { ok: true, order };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err) };
      }
    };

    return {
      createOrder,
      fetchOrdersByCustomerEmail,
      fetchOrderById,
      simulatePayment,
      requestRefund,
    };
  }, []);

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
}
