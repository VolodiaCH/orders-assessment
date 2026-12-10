import { beforeEach, describe, expect, it } from "vitest";
import { getPool } from "../../db/pool";
import { getProductStockById, resetDatabase, seedCustomer, seedProduct } from "../../test-support/db";
import { processExpiredOrders } from "../../workers/expiration.worker";
import { createOrder, refundOrder, simulateOrderPayment } from "./orders.service";

beforeEach(async () => {
  await resetDatabase();
});

async function expireOrdersNow(orderIds: readonly string[]): Promise<void> {
  await getPool().query(
    `UPDATE orders SET expires_at = now() - interval '1 minute' WHERE id = ANY($1)`,
    [orderIds],
  );
}

async function countEmailNotifications(orderId: string): Promise<number> {
  const { rows } = await getPool().query<{ count: number }>(
    `SELECT count(*)::int AS count FROM email_notifications WHERE order_id = $1`,
    [orderId],
  );
  return rows[0].count;
}

function rejectionOf(result: PromiseSettledResult<unknown>): unknown {
  if (result.status !== "rejected") {
    throw new Error("Expected a rejected settlement");
  }
  return result.reason;
}

describe("concurrent createOrder", () => {
  it("lets exactly one of two concurrent orders win the last unit of non-backorder stock", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 1, allowSellingWhenOutOfStock: false });

    const results = await Promise.allSettled([
      createOrder({ customerEmail: customer.email, items: [{ productId: product.id, quantity: 1 }] }),
      createOrder({ customerEmail: customer.email, items: [{ productId: product.id, quantity: 1 }] }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejectionOf(rejected[0])).toMatchObject({ statusCode: 409, code: "OUT_OF_STOCK" });

    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(0);
  });

  it("does not deadlock when concurrent multi-item orders lock overlapping products in reversed order", async () => {
    const customer = await seedCustomer(getPool());
    const productA = await seedProduct(getPool(), { inStock: 10 });
    const productB = await seedProduct(getPool(), { inStock: 10 });

    const results = await Promise.allSettled([
      createOrder({
        customerEmail: customer.email,
        items: [
          { productId: productA.id, quantity: 1 },
          { productId: productB.id, quantity: 1 },
        ],
      }),
      createOrder({
        customerEmail: customer.email,
        items: [
          { productId: productB.id, quantity: 1 },
          { productId: productA.id, quantity: 1 },
        ],
      }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    expect(fulfilled).toHaveLength(2);

    await expect(getProductStockById(getPool(), productA.id)).resolves.toBe(8);
    await expect(getProductStockById(getPool(), productB.id)).resolves.toBe(8);
  });
});

describe("concurrent simulateOrderPayment", () => {
  it("lets exactly one of two concurrent payment attempts succeed and enqueues a single email", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 10 });
    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    const results = await Promise.allSettled([
      simulateOrderPayment(order.id, { outcome: "success" }),
      simulateOrderPayment(order.id, { outcome: "success" }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejectionOf(rejected[0])).toMatchObject({ statusCode: 409, code: "INVALID_ORDER_STATE" });

    await expect(countEmailNotifications(order.id)).resolves.toBe(1);
  });
});

describe("concurrent refundOrder", () => {
  it("lets exactly one of two concurrent refund attempts succeed and restores stock exactly once", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 5 });
    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 2 }],
    });
    await simulateOrderPayment(order.id, { outcome: "success" });

    const results = await Promise.allSettled([refundOrder(order.id), refundOrder(order.id)]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejectionOf(rejected[0])).toMatchObject({ statusCode: 409, code: "INVALID_ORDER_STATE" });

    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(5);
  });
});

describe("concurrent processExpiredOrders", () => {
  it("processes each expired order exactly once and restores stock exactly once across simulated worker instances", async () => {
    const customer = await seedCustomer(getPool());
    const productA = await seedProduct(getPool(), { inStock: 5 });
    const productB = await seedProduct(getPool(), { inStock: 5 });
    const productC = await seedProduct(getPool(), { inStock: 5 });

    const orderA = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: productA.id, quantity: 2 }],
    });
    const orderB = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: productB.id, quantity: 1 }],
    });
    const orderC = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: productC.id, quantity: 3 }],
    });
    const orderIds = [orderA.id, orderB.id, orderC.id];
    await expireOrdersNow(orderIds);

    const [processedByFirst, processedBySecond] = await Promise.all([
      processExpiredOrders(),
      processExpiredOrders(),
    ]);

    expect(processedByFirst + processedBySecond).toBe(3);

    const { rows } = await getPool().query<{ order_status: string }>(
      `SELECT order_status FROM orders WHERE id = ANY($1)`,
      [orderIds],
    );
    for (const row of rows) {
      expect(row.order_status).toBe("expired");
    }

    await expect(getProductStockById(getPool(), productA.id)).resolves.toBe(5);
    await expect(getProductStockById(getPool(), productB.id)).resolves.toBe(5);
    await expect(getProductStockById(getPool(), productC.id)).resolves.toBe(5);
  });
});
