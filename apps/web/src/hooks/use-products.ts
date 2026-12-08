import { useContext } from "react";
import {
  ProductsContext,
  type ProductsContextValue,
} from "../context/products-context";

export function useProducts(): ProductsContextValue {
  const context = useContext(ProductsContext);

  if (!context) {
    throw new Error("useProducts must be used within a ProductsProvider");
  }

  return context;
}
