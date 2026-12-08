import { BrowserRouter } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { CustomerProvider } from "./context/CustomerContext";
import { OrdersProvider } from "./context/OrdersContext";
import { ProductsProvider } from "./context/ProductsContext";
import RouterApp from "./router/RouterApp";

export default function App() {
  return (
    <BrowserRouter>
      <ProductsProvider>
        <CustomerProvider>
          <OrdersProvider>
            <CartProvider>
              <RouterApp />
            </CartProvider>
          </OrdersProvider>
        </CustomerProvider>
      </ProductsProvider>
    </BrowserRouter>
  );
}
