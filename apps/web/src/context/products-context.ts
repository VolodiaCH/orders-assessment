import { createContext } from "react";
import type { Product } from "@orders/shared";

export interface ProductsContextValue {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const ProductsContext = createContext<ProductsContextValue | null>(null);
