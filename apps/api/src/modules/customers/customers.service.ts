import type { Customer } from "@orders/shared";
import { ApiError } from "../../lib/api-error";
import {
  deleteCustomerCoupon,
  findCustomerById,
  insertCustomerCoupon,
  updateCustomerCouponExpired,
} from "./customers.repository";
import type { CreateCouponInput } from "./customers.schema";

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
}

async function getCustomerOrThrow(customerId: string): Promise<Customer> {
  const customer = await findCustomerById(customerId);
  if (!customer) {
    throw new ApiError(404, "CUSTOMER_NOT_FOUND", `Customer "${customerId}" was not found.`);
  }
  return customer;
}

export async function addCustomerCoupon(
  customerId: string,
  input: CreateCouponInput,
): Promise<Customer> {
  await getCustomerOrThrow(customerId);

  const normalizedCode = input.code.trim().toUpperCase();

  try {
    await insertCustomerCoupon(customerId, {
      code: normalizedCode,
      discountPercentage: input.discountPercentage,
      category: input.category,
      expired: input.expired,
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(
        409,
        "COUPON_CONFLICT",
        `Coupon "${normalizedCode}" already exists for this customer.`,
      );
    }
    throw err;
  }

  return getCustomerOrThrow(customerId);
}

export async function setCustomerCouponExpired(
  customerId: string,
  code: string,
  expired: boolean,
): Promise<Customer> {
  await getCustomerOrThrow(customerId);

  const updated = await updateCustomerCouponExpired(customerId, code, expired);
  if (!updated) {
    throw new ApiError(404, "COUPON_NOT_FOUND", `Coupon "${code}" was not found for this customer.`);
  }

  return getCustomerOrThrow(customerId);
}

export async function removeCustomerCoupon(customerId: string, code: string): Promise<Customer> {
  await getCustomerOrThrow(customerId);

  const deleted = await deleteCustomerCoupon(customerId, code);
  if (!deleted) {
    throw new ApiError(404, "COUPON_NOT_FOUND", `Coupon "${code}" was not found for this customer.`);
  }

  return getCustomerOrThrow(customerId);
}
