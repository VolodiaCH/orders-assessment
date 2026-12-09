import { beforeEach, describe, expect, it } from "vitest";
import { getPool } from "../../db/pool";
import { ApiError } from "../../lib/api-error";
import { getProductStockById, resetDatabase, seedCustomer, seedProduct } from "../../test-support/db";
import {
  createOrder,
  getOrderById,
  listOrdersByFilter,
  refundOrder,
  simulateOrderPayment,
} from "./orders.service";

beforeEach(async () => {
  await resetDatabase();
});

async function expireOrderNow(orderId: string): Promise<void> {
  await getPool().query(`UPDATE orders SET expires_at = now() - interval '1 minute' WHERE id = $1`, [
    orderId,
  ]);
}

describe("createOrder", () => {
  it("rejects an item that is out of stock and does not allow backorders", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 0, allowSellingWhenOutOfStock: false });

    await expect(
      createOrder({ customerEmail: customer.email, items: [{ productId: product.id, quantity: 1 }] }),
    ).rejects.toMatchObject({ statusCode: 409, code: "OUT_OF_STOCK" } satisfies Partial<ApiError>);
  });

  it("rejects an item ordered beyond available stock when backorders are disallowed", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 2, allowSellingWhenOutOfStock: false });

    await expect(
      createOrder({ customerEmail: customer.email, items: [{ productId: product.id, quantity: 3 }] }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INSUFFICIENT_STOCK" });
  });

  it("allows a backorder, decrements stock to zero, and flags the item", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 1, allowSellingWhenOutOfStock: true });

    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 3 }],
    });

    expect(order.items[0].outOfStockWarning).toBe(true);
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(0);
  });

  it("reserves stock for a normal order", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 10, allowSellingWhenOutOfStock: false });

    await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 4 }],
    });

    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(6);
  });

  it("applies the discount before VAT and persists the immutable snapshot", async () => {
    const customer = await seedCustomer(getPool(), {
      deliveryCountry: "GB",
      orderCurrency: "GBP",
      discountCoupons: [{ code: "TEN", expired: false, discountPercentage: 10, category: null }],
    });
    const product = await seedProduct(getPool(), { gbpMinor: 10000, inStock: 10 });

    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
      couponCode: "ten",
    });

    expect(order.pricing.subtotalMinor).toBe(10000);
    expect(order.pricing.discountMinor).toBe(1000);
    expect(order.pricing.taxableAmountMinor).toBe(9000);
    expect(order.pricing.vatRatePercentage).toBe(20);
    expect(order.pricing.vatMinor).toBe(1800);
    expect(order.pricing.totalMinor).toBe(10800);
    expect(order.appliedCouponCode).toBe("TEN");
    expect(order.orderStatus).toBe("pending_payment");
    expect(order.paymentStatus).toBe("unpaid");
  });

  it("rejects an expired coupon", async () => {
    const customer = await seedCustomer(getPool(), {
      discountCoupons: [{ code: "OLD", expired: true, discountPercentage: 50, category: null }],
    });
    const product = await seedProduct(getPool());

    await expect(
      createOrder({
        customerEmail: customer.email,
        items: [{ productId: product.id, quantity: 1 }],
        couponCode: "OLD",
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_COUPON" });
  });

  it("rejects an unknown customer", async () => {
    const product = await seedProduct(getPool());

    await expect(
      createOrder({ customerEmail: "nobody@example.test", items: [{ productId: product.id, quantity: 1 }] }),
    ).rejects.toMatchObject({ statusCode: 404, code: "CUSTOMER_NOT_FOUND" });
  });
});

describe("simulateOrderPayment", () => {
  it("marks a pending order paid and enqueues a confirmation email", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool());
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    const paid = await simulateOrderPayment(created.id, { outcome: "success" });

    expect(paid.orderStatus).toBe("paid");
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.emailStatus).toBe("pending");
  });

  it("keeps a failed payment attempt pending and payable", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool());
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    const result = await simulateOrderPayment(created.id, { outcome: "failed" });

    expect(result.orderStatus).toBe("pending_payment");
    expect(result.paymentStatus).toBe("failed");
  });

  it("lazily expires a pending order past its expiry, restores stock, and rejects the payment", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 5 });
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 2 }],
    });
    await expireOrderNow(created.id);

    await expect(simulateOrderPayment(created.id, { outcome: "success" })).rejects.toMatchObject({
      statusCode: 409,
      code: "ORDER_EXPIRED",
    });
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(5);
  });

  it("rejects paying an order that is not pending", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool());
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });
    await simulateOrderPayment(created.id, { outcome: "success" });

    await expect(simulateOrderPayment(created.id, { outcome: "success" })).rejects.toMatchObject({
      statusCode: 409,
      code: "INVALID_ORDER_STATE",
    });
  });
});

describe("refundOrder", () => {
  it("refunds a paid order and restores its reserved stock", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { inStock: 5 });
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 2 }],
    });
    await simulateOrderPayment(created.id, { outcome: "success" });

    const refunded = await refundOrder(created.id);

    expect(refunded.orderStatus).toBe("refunded");
    expect(refunded.paymentStatus).toBe("refunded");
    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(5);
  });

  it("rejects refunding an order that was never paid", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool());
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    await expect(refundOrder(created.id)).rejects.toMatchObject({
      statusCode: 409,
      code: "INVALID_ORDER_STATE",
    });
  });
});

describe("simulateOrderPayment - failed then successful payment", () => {
  it("keeps the order pending with no email after a failed attempt, then pays and enqueues an email on retry", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool());
    const created = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    const failed = await simulateOrderPayment(created.id, { outcome: "failed" });
    expect(failed.orderStatus).toBe("pending_payment");
    expect(failed.paymentStatus).toBe("failed");

    const { rows: afterFailureRows } = await getPool().query<{ count: number }>(
      `SELECT count(*)::int AS count FROM email_notifications WHERE order_id = $1`,
      [created.id],
    );
    expect(afterFailureRows[0].count).toBe(0);

    const paid = await simulateOrderPayment(created.id, { outcome: "success" });
    expect(paid.orderStatus).toBe("paid");
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.emailStatus).toBe("pending");
  });
});

describe("createOrder - coupon category matching", () => {
  it("does not apply a coupon whose category does not match any ordered item", async () => {
    const customer = await seedCustomer(getPool(), {
      discountCoupons: [{ code: "ELEC10", expired: false, discountPercentage: 10, category: "electronics" }],
    });
    const product = await seedProduct(getPool(), { category: "furniture", gbpMinor: 5000, inStock: 10 });

    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
      couponCode: "ELEC10",
    });

    expect(order.pricing.discountMinor).toBe(0);
    expect(order.appliedCouponCode).toBeNull();
  });
});

describe("createOrder - pricing snapshot immutability", () => {
  it("does not reflect a later product price change in an already-created order", async () => {
    const customer = await seedCustomer(getPool());
    const product = await seedProduct(getPool(), { gbpMinor: 2000, inStock: 10 });

    const order = await createOrder({
      customerEmail: customer.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    await getPool().query(`UPDATE products SET price_gbp_minor = $2 WHERE id = $1`, [product.id, 9999]);

    const reloaded = await getOrderById(order.id);
    expect(reloaded.pricing.subtotalMinor).toBe(order.pricing.subtotalMinor);
    expect(reloaded.pricing.vatMinor).toBe(order.pricing.vatMinor);
    expect(reloaded.pricing.totalMinor).toBe(order.pricing.totalMinor);
  });
});

describe("createOrder - unsupported currency", () => {
  it("rejects an order when the product has no price in the customer's order currency, leaving stock untouched", async () => {
    const customer = await seedCustomer(getPool(), { deliveryCountry: "IE", orderCurrency: "EUR" });
    const product = await seedProduct(getPool(), { inStock: 10 });
    await getPool().query(`UPDATE products SET price_eur_minor = NULL WHERE id = $1`, [product.id]);

    await expect(
      createOrder({ customerEmail: customer.email, items: [{ productId: product.id, quantity: 1 }] }),
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR" });

    await expect(getProductStockById(getPool(), product.id)).resolves.toBe(10);
  });
});

describe("listOrdersByFilter", () => {
  it("returns only the requested customer's orders with accurate order/payment/email statuses", async () => {
    const customerA = await seedCustomer(getPool(), { email: "alice@example.test" });
    const customerB = await seedCustomer(getPool(), { email: "bob@example.test" });
    const product = await seedProduct(getPool(), { inStock: 10 });

    const orderA = await createOrder({
      customerEmail: customerA.email,
      items: [{ productId: product.id, quantity: 1 }],
    });
    await simulateOrderPayment(orderA.id, { outcome: "success" });
    await createOrder({
      customerEmail: customerB.email,
      items: [{ productId: product.id, quantity: 1 }],
    });

    const results = await listOrdersByFilter({ customerEmail: customerA.email });

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(orderA.id);
    expect(results[0].orderStatus).toBe("paid");
    expect(results[0].paymentStatus).toBe("paid");
    expect(results[0].emailStatus).toBe("pending");
  });
});
