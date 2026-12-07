import { BrowserRouter } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { CustomerProvider } from "./context/CustomerContext";
import RouterApp from "./router/RouterApp";

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <CartProvider>
          <RouterApp />
        </CartProvider>
      </CustomerProvider>
    </BrowserRouter>
  );
}
