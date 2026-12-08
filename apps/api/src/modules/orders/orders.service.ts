import {
  buildPricedCartLines,
  calculateOrderPricing,
  getProductStockStatus,
  type Customer,
  type DiscountCoupon,
  type Order,
  type OrderItemInput,
  type OrderItemSnapshot,
} from "@orders/shared";
import { getPool } from "../../db/pool";
import { ApiError } from "../../lib/api-error";
import { findCustomerByEmail } from "../customers/customers.repository";
import { decrementProductStock, findProductsByIdsForUpdate } from "../products/products.repository";
import {
  findOrderById as findOrderByIdInRepository,
  insertOrderWithItems,
  listOrders as listOrdersInRepository,
} from "./orders.repository";
import type { CreateOrderInput } from "./orders.schema";

const ORDER_EXPIRATION_MS = 10 * 60 * 1000;

/**
 * Merges duplicate productId entries so stock is reserved and checked once
 * per product, rather than once per line referencing the same product.
 */
function aggregateItemsByProduct(items: readonly OrderItemInput[]): OrderItemInput[] {
  const quantityByProductId = new Map<string, number>();
  const productIdOrder: string[] = [];

  for (const item of items) {
    if (!quantityByProductId.has(item.productId)) {
      productIdOrder.push(item.productId);
      quantityByProductId.set(item.productId, 0);
    }
    quantityByProductId.set(
      item.productId,
      quantityByProductId.get(item.productId)! + item.quantity,
    );
  }

  return productIdOrder.map((productId) => ({
    productId,
    quantity: quantityByProductId.get(productId)!,
  }));
}

function resolveCoupon(customer: Customer, couponCode: string | undefined): DiscountCoupon | null {
  if (!couponCode) {
    return null;
  }

  const normalizedCode = couponCode.trim().toUpperCase();
  const coupon = customer.discountCoupons.find(
    (candidate) => candidate.code.toUpperCase() === normalizedCode,
  );

  if (!coupon) {
    throw new ApiError(
      400,
      "INVALID_COUPON",
      `Coupon "${couponCode}" is not available for this customer.`,
    );
  }

  if (coupon.expired) {
    throw new ApiError(400, "INVALID_COUPON", `Coupon "${coupon.code}" has expired.`);
  }

  return coupon;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const customer = await findCustomerByEmail(input.customerEmail);
  if (!customer) {
    throw new ApiError(
      404,
      "CUSTOMER_NOT_FOUND",
      `Customer with email "${input.customerEmail}" was not found.`,
    );
  }

  const coupon = resolveCoupon(customer, input.couponCode);
  const items = aggregateItemsByProduct(input.items);

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    const productIds = items.map((item) => item.productId);
    const lockedProducts = await findProductsByIdsForUpdate(productIds, client);
    const lockedProductsById = new Map(lockedProducts.map((product) => [product.id, product]));

    const missingProductId = productIds.find((id) => !lockedProductsById.has(id));
    if (missingProductId) {
      throw new ApiError(
        404,
        "PRODUCT_NOT_FOUND",
        `Product "${missingProductId}" was not found.`,
      );
    }

    const pricedLines = buildPricedCartLines(items, lockedProducts, customer.orderCurrency);

    const orderItems: OrderItemSnapshot[] = pricedLines.map((line) => {
      if (line.unitPriceMinor === null || line.lineSubtotalMinor === null) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          `Product "${line.product.name}" is not available in ${customer.orderCurrency}.`,
        );
      }

      const stockStatus = getProductStockStatus(line.product, line.quantity);
      if (stockStatus.isBlockedOutOfStock) {
        throw new ApiError(
          409,
          "OUT_OF_STOCK",
          `Product "${line.product.name}" is out of stock.`,
        );
      }
      if (stockStatus.isInsufficientStock) {
        throw new ApiError(
          409,
          "INSUFFICIENT_STOCK",
          `Only ${line.product.inStock} unit(s) of "${line.product.name}" are available.`,
        );
      }

      return {
        productId: line.product.id,
        productName: line.product.name,
        category: line.product.category,
        quantity: line.quantity,
        unitPriceMinor: line.unitPriceMinor,
        lineSubtotalMinor: line.lineSubtotalMinor,
        outOfStockWarning: stockStatus.isBackorder,
      };
    });

    const pricing = calculateOrderPricing(
      pricedLines,
      customer.orderCurrency,
      customer.deliveryCountry,
      coupon,
    );

    for (const item of orderItems) {
      await decrementProductStock(client, item.productId, item.quantity);
    }

    const order = await insertOrderWithItems(client, {
      customerId: customer.id,
      customerEmail: customer.email,
      customerName: customer.name,
      currency: customer.orderCurrency,
      deliveryCountry: customer.deliveryCountry,
      pricing,
      appliedCouponCode: pricing.discountMinor > 0 && coupon ? coupon.code : null,
      items: orderItems,
      expiresAt: new Date(Date.now() + ORDER_EXPIRATION_MS),
    });

    await client.query("COMMIT");
    return order;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getOrderById(id: string): Promise<Order> {
  const order = await findOrderByIdInRepository(id);
  if (!order) {
    throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${id}" was not found.`);
  }
  return order;
}

export async function listOrdersByFilter(filter: { customerEmail?: string }): Promise<Order[]> {
  return listOrdersInRepository(filter);
}
