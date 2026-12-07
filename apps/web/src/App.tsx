import { BrowserRouter } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { CustomerProvider } from "./context/CustomerContext";
import { OrdersProvider } from "./context/OrdersContext";
import RouterApp from "./router/RouterApp";

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <OrdersProvider>
          <CartProvider>
            <RouterApp />
          </CartProvider>
        </OrdersProvider>
      </CustomerProvider>
    </BrowserRouter>
  );
}
