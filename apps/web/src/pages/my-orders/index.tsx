import { Navigate } from "react-router-dom";
import { useCustomer } from "../../hooks/use-customer";
import { useOrders } from "../../hooks/use-orders";
import { MyOrdersView } from "./MyOrdersView";

export default function MyOrdersPage() {
  const { currentCustomer, isSignedIn } = useCustomer();
  const { getOrdersByCustomerEmail } = useOrders();

  if (!isSignedIn || !currentCustomer) {
    return <Navigate to="/sign-in" replace />;
  }

  const orders = getOrdersByCustomerEmail(currentCustomer.email);

  return (
    <MyOrdersView
      orders={orders}
      customerName={currentCustomer.name}
      customerEmail={currentCustomer.email}
    />
  );
}
