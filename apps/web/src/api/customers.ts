import type { Customer } from "@orders/shared";
import { apiRequest } from "./client";

export function fetchCustomers(): Promise<Customer[]> {
  return apiRequest<Customer[]>("/customers");
}
