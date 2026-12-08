import type { Customer, CreateCouponRequest } from "@orders/shared";
import { apiRequest } from "./client";

export function fetchCustomers(): Promise<Customer[]> {
  return apiRequest<Customer[]>("/customers");
}

export function createCustomerCoupon(
  customerId: string,
  input: CreateCouponRequest,
): Promise<Customer> {
  return apiRequest<Customer>(`/customers/${encodeURIComponent(customerId)}/coupons`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCustomerCoupon(
  customerId: string,
  code: string,
  expired: boolean,
): Promise<Customer> {
  return apiRequest<Customer>(
    `/customers/${encodeURIComponent(customerId)}/coupons/${encodeURIComponent(code)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ expired }),
    },
  );
}

export function deleteCustomerCoupon(customerId: string, code: string): Promise<Customer> {
  return apiRequest<Customer>(
    `/customers/${encodeURIComponent(customerId)}/coupons/${encodeURIComponent(code)}`,
    { method: "DELETE" },
  );
}
