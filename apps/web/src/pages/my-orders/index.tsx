import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import type { Order } from "@orders/shared";
import { useCustomer } from "../../hooks/use-customer";
import { useOrders } from "../../hooks/use-orders";
import { MyOrdersView } from "./MyOrdersView";

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Failed to load orders.";
}

export default function MyOrdersPage() {
  const { currentCustomer, isSignedIn } = useCustomer();
  const { fetchOrdersByCustomerEmail } = useOrders();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const customerEmail = currentCustomer?.email;

  useEffect(() => {
    if (!customerEmail) {
      return;
    }

    let isActive = true;

    async function loadOrders(email: string) {
      setIsLoading(true);
      try {
        const loadedOrders = await fetchOrdersByCustomerEmail(email);
        if (!isActive) {
          return;
        }
        setOrders(loadedOrders);
        setError(null);
      } catch (err) {
        if (isActive) {
          setError(toErrorMessage(err));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadOrders(customerEmail);

    return () => {
      isActive = false;
    };
  }, [customerEmail, fetchOrdersByCustomerEmail]);

  if (!isSignedIn || !currentCustomer) {
    return <Navigate to="/sign-in" replace />;
  }

  return (
    <MyOrdersView
      orders={orders}
      customerName={currentCustomer.name}
      customerEmail={currentCustomer.email}
      isLoading={isLoading}
      error={error}
    />
  );
}
