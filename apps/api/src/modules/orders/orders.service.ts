import type { PoolClient } from "pg";
import {
  buildPricedCartLines,
  calculateOrderPricing,
  getProductStockStatus,
  type Customer,
  type DiscountCoupon,
  type Order,
  type OrderItemInput,
} from "@orders/shared";
import { getPool } from "../../db/pool";
import { withTransaction } from "../../db/transaction";
import { ApiError } from "../../lib/api-error";
import { findCustomerByEmail } from "../customers/customers.repository";
import {
  decrementProductStock,
  findProductsByIdsForUpdate,
  restoreProductStock,
} from "../products/products.repository";
import { enqueueOrderConfirmationEmail } from "../notifications/notifications.repository";
import {
  findOrderById as findOrderByIdInRepository,
  findOrderItemStockReservations,
  insertOrderWithItems,
  listOrders as listOrdersInRepository,
  lockOrderStateById,
  markOrderExpired,
  markOrderPaid,
  markOrderPaymentFailed,
  markOrderRefunded,
  type OrderItemPersistInput,
} from "./orders.repository";
import type { CreateOrderInput, SimulatePaymentInput } from "./orders.schema";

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

  return withTransaction(getPool(), async (client) => {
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

    const orderItems: OrderItemPersistInput[] = pricedLines.map((line) => {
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
        // Mirrors decrementProductStock's GREATEST(in_stock - quantity, 0)
        // clamp: this is the amount actually taken from stock, which can be
        // less than `quantity` for a backorder. Must stay in sync with that
        // clamp so expiration/refund restores the exact amount reserved.
        stockDecrement: Math.min(line.product.inStock, line.quantity),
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

    return insertOrderWithItems(client, {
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
  });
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

/**
 * Restores the stock reserved by an order's items (the actual
 * `stockDecrement` taken at creation time, not `quantity`). Shared by the
 * payment/refund flows here and the expiration worker so this domain
 * invariant lives in exactly one place.
 */
export async function restoreStockForOrder(client: PoolClient, orderId: string): Promise<void> {
  const reservations = await findOrderItemStockReservations(client, orderId);
  for (const reservation of reservations) {
    await restoreProductStock(client, reservation.productId, reservation.stockDecrement);
  }
}

function buildExpiredOrderError(id: string): ApiError {
  return new ApiError(409, "ORDER_EXPIRED", `Order "${id}" has expired and can no longer be paid.`);
}

/**
 * Simulates a payment outcome for a pending order. Runs under a row lock on
 * the order so concurrent pay attempts cannot race. An order found past its
 * `expiresAt` is lazily transitioned to `expired` (restoring its reserved
 * stock) and the payment is rejected, rather than silently accepted. Any
 * order already in `expired` status — whether just transitioned above or on
 * a prior request — consistently rejects with `ORDER_EXPIRED`.
 */
export async function simulateOrderPayment(
  id: string,
  input: SimulatePaymentInput,
): Promise<Order> {
  const rejection = await withTransaction(getPool(), async (client) => {
    const orderState = await lockOrderStateById(client, id);
    if (!orderState) {
      throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${id}" was not found.`);
    }

    const isNewlyExpired =
      orderState.orderStatus === "pending_payment" &&
      orderState.expiresAt.getTime() <= Date.now();

    if (isNewlyExpired) {
      await restoreStockForOrder(client, id);
      await markOrderExpired(client, id);
      return buildExpiredOrderError(id);
    }

    if (orderState.orderStatus === "expired") {
      return buildExpiredOrderError(id);
    }

    if (orderState.orderStatus !== "pending_payment") {
      throw new ApiError(
        409,
        "INVALID_ORDER_STATE",
        `Order "${id}" is "${orderState.orderStatus}" and cannot be paid.`,
      );
    }

    if (input.outcome === "failed") {
      await markOrderPaymentFailed(client, id);
    } else {
      await markOrderPaid(client, id);
      await enqueueOrderConfirmationEmail(client, id, orderState.customerEmail);
    }

    return null;
  });

  if (rejection) {
    throw rejection;
  }

  return getOrderById(id);
}

/**
 * Processes a full refund for a paid order. Runs under a row lock on the
 * order so concurrent refund/pay attempts cannot race, and atomically
 * restores the stock reserved by the order's items.
 */
export async function refundOrder(id: string): Promise<Order> {
  await withTransaction(getPool(), async (client) => {
    const orderState = await lockOrderStateById(client, id);
    if (!orderState) {
      throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${id}" was not found.`);
    }

    if (orderState.orderStatus !== "paid" || orderState.paymentStatus !== "paid") {
      throw new ApiError(
        409,
        "INVALID_ORDER_STATE",
        `Order "${id}" is not eligible for a full refund.`,
      );
    }

    await restoreStockForOrder(client, id);
    await markOrderRefunded(client, id);
  });

  return getOrderById(id);
}
