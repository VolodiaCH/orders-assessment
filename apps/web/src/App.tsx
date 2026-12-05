import { BrowserRouter } from "react-router-dom";
import { CustomerProvider } from "./context/CustomerContext";
import RouterApp from "./router/RouterApp";

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <RouterApp />
      </CustomerProvider>
    </BrowserRouter>
  );
}
