import { useContext } from "react";
import {
  CustomerContext,
  type CustomerContextValue,
} from "../context/customer-context";

export function useCustomer(): CustomerContextValue {
  const context = useContext(CustomerContext);

  if (!context) {
    throw new Error("useCustomer must be used within a CustomerProvider");
  }

  return context;
}
