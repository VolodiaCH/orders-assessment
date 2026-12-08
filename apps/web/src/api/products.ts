import type { Product } from "@orders/shared";
import { apiRequest } from "./client";

export function fetchProducts(): Promise<Product[]> {
  return apiRequest<Product[]>("/products");
}
