import { beforeEach, describe, expect, it } from "vitest";
import { getPool } from "../db/pool";
import { getProductStockById, resetDatabase, seedCustomer, seedProduct } from "../test-support/db";
import { createOrder, simulateOrderPayment } from "../modules/orders/orders.service";
import { processExpiredOrders } from "./expiration.worker";

beforeEach(async () => {
  await resetDatabase();
});

async function expireOrdersNow(orderIds: readonly string[]): Promise<void> {
  await getPool().query(
    `UPDATE orders SET expires_at = now() - interval '1 minute' WHERE id = ANY($1)`,
    [orderIds],
  );
}

async function getOrderStatus(orderId: string): Promise<string> {
  const { rows } = await getPool().query<{ order_status: string }>(
    `SELECT order_status FROM orders WHERE id = $1`,
    [orderId],
  );
  return rows[0].order_status;
}

describe("processExpiredOrders", () => {
  it("expires a pending order past its expiry and restores its reserved stock", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 10, allowSellingWhenOutOfStock: false });
    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 3 }],
    });
    await expireOrdersNow([order.id]);

    await expect(processExpiredOrders()).resolves.toBe(1);

    await expect(getOrderStatus(order.id)).resolves.toBe("expired");
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(10);
  });

  it("restores only the actual stock_decrement for a backorder, never inflating stock beyond it", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 2, allowSellingWhenOutOfStock: true });
    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 5 }],
    });
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(0);
    await expireOrdersNow([order.id]);

    await expect(processExpiredOrders()).resolves.toBe(1);

    await expect(getOrderStatus(order.id)).resolves.toBe("expired");
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(2);
  });

  it("leaves non-expired pending orders and already paid/refunded orders untouched", async () => {
    const customer = await seedCustomer(getPool());

    const pendingProduct = await seedProduct(getPool(), { inStock: 10 });
    const pendingOrder = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: pendingProduct.id, quantity: 1 }],
    });

    const paidProduct = await seedProduct(getPool(), { inStock: 10 });
    const paidOrder = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: paidProduct.id, quantity: 1 }],
    });
    await simulateOrderPayment(paidOrder.id, { outcome: "success" });
    await expireOrdersNow([paidOrder.id]);

    const refundedProduct = await seedProduct(getPool(), { inStock: 10 });
    const refundedOrder = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: refundedProduct.id, quantity: 1 }],
    });
    await simulateOrderPayment(refundedOrder.id, { outcome: "success" });
    await getPool().query(
      `UPDATE orders SET order_status = 'refunded', payment_status = 'refunded' WHERE id = $1`,
      [refundedOrder.id],
    );
    await expireOrdersNow([refundedOrder.id]);

    await expect(processExpiredOrders()).resolves.toBe(0);

    await expect(getOrderStatus(pendingOrder.id)).resolves.toBe("pending_payment");
    await expect(getProductStockById(getPool(), pendingProduct.id)).resolves.toBe(9);

    await expect(getOrderStatus(paidOrder.id)).resolves.toBe("paid");
    await expect(getProductStockById(getPool(), paidProduct.id)).resolves.toBe(9);

    await expect(getOrderStatus(refundedOrder.id)).resolves.toBe("refunded");
    await expect(getProductStockById(getPool(), refundedProduct.id)).resolves.toBe(9);
  });

  it("is idempotent when run again on already-expired orders", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 5 });
    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 2 }],
    });
    await expireOrdersNow([order.id]);

    await expect(processExpiredOrders()).resolves.toBe(1);
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(5);

    await expect(processExpiredOrders()).resolves.toBe(0);
    await expect(getOrderStatus(order.id)).resolves.toBe("expired");
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(5);
  });
});
