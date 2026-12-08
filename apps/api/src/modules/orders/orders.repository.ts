import type { PoolClient } from "pg";
import type {
  DeliveryCountry,
  EmailNotificationStatus,
  Order,
  OrderCurrency,
  OrderItemSnapshot,
  OrderPricingBreakdown,
  OrderStatus,
  PaymentStatus,
  ProductCategory,
} from "@orders/shared";
import { getPool } from "../../db/pool";
import { findLatestEmailStatusesByOrderIds } from "../notifications/notifications.repository";

interface OrderRow {
  id: string;
  customer_id: string;
  customer_email: string;
  customer_name: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  currency: OrderCurrency;
  delivery_country: DeliveryCountry;
  subtotal_minor: number;
  discount_minor: number;
  taxable_amount_minor: number;
  vat_rate_percentage: number;
  vat_minor: number;
  total_minor: number;
  applied_coupon_code: string | null;
  created_at: Date;
  expires_at: Date;
}

interface OrderItemRow {
  order_id: string;
  product_id: string;
  product_name: string;
  category: ProductCategory;
  unit_price_minor: number;
  quantity: number;
  line_subtotal_minor: number;
  out_of_stock_warning: boolean;
  stock_decrement: number;
}

const ORDER_COLUMNS = `
  id, customer_id, customer_email, customer_name, order_status, payment_status,
  currency, delivery_country, subtotal_minor, discount_minor, taxable_amount_minor,
  vat_rate_percentage, vat_minor, total_minor, applied_coupon_code, created_at, expires_at
`;

const ORDER_ITEM_COLUMNS = `
  order_id, product_id, product_name, category, unit_price_minor,
  quantity, line_subtotal_minor, out_of_stock_warning, stock_decrement
`;

function mapOrderItemRow(row: OrderItemRow): OrderItemSnapshot {
  return {
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    quantity: row.quantity,
    unitPriceMinor: row.unit_price_minor,
    lineSubtotalMinor: row.line_subtotal_minor,
    outOfStockWarning: row.out_of_stock_warning,
  };
}

function mapOrderRow(
  row: OrderRow,
  items: OrderItemSnapshot[],
  emailStatus: EmailNotificationStatus | undefined,
): Order {
  const pricing: OrderPricingBreakdown = {
    currency: row.currency,
    deliveryCountry: row.delivery_country,
    subtotalMinor: row.subtotal_minor,
    discountMinor: row.discount_minor,
    taxableAmountMinor: row.taxable_amount_minor,
    vatRatePercentage: row.vat_rate_percentage,
    vatMinor: row.vat_minor,
    totalMinor: row.total_minor,
  };

  return {
    id: row.id,
    customerId: row.customer_id,
    customerEmail: row.customer_email,
    customerName: row.customer_name,
    appliedCouponCode: row.applied_coupon_code,
    items,
    pricing,
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    emailStatus,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
  };
}

async function fetchOrders(whereClause: string, params: unknown[]): Promise<Order[]> {
  const pool = getPool();

  const { rows: orderRows } = await pool.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS} FROM orders ${whereClause} ORDER BY created_at DESC`,
    params,
  );

  if (orderRows.length === 0) {
    return [];
  }

  const orderIds = orderRows.map((row) => row.id);
  const { rows: itemRows } = await pool.query<OrderItemRow>(
    `SELECT ${ORDER_ITEM_COLUMNS} FROM order_items WHERE order_id = ANY($1) ORDER BY id`,
    [orderIds],
  );

  const itemsByOrderId = new Map<string, OrderItemSnapshot[]>();
  for (const row of itemRows) {
    const items = itemsByOrderId.get(row.order_id) ?? [];
    items.push(mapOrderItemRow(row));
    itemsByOrderId.set(row.order_id, items);
  }

  const emailStatusByOrderId = await findLatestEmailStatusesByOrderIds(orderIds);

  return orderRows.map((row) =>
    mapOrderRow(row, itemsByOrderId.get(row.id) ?? [], emailStatusByOrderId.get(row.id)),
  );
}

export async function findOrderById(id: string): Promise<Order | null> {
  const orders = await fetchOrders("WHERE id = $1", [id]);
  return orders[0] ?? null;
}

export async function listOrders(filter: { customerEmail?: string }): Promise<Order[]> {
  if (filter.customerEmail) {
    return fetchOrders("WHERE lower(customer_email) = lower($1)", [filter.customerEmail]);
  }
  return fetchOrders("", []);
}

/**
 * An order item snapshot plus the stock quantity actually decremented for it
 * at creation time. `stockDecrement` can be less than `quantity` for
 * backorders (product sold while out of stock) — restoring stock on
 * expiration/refund must use this actual amount, not `quantity`, or it
 * inflates `products.in_stock` beyond what was ever reserved.
 */
export interface OrderItemPersistInput extends OrderItemSnapshot {
  stockDecrement: number;
}

export interface InsertOrderParams {
  customerId: string;
  customerEmail: string;
  customerName: string;
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  pricing: OrderPricingBreakdown;
  appliedCouponCode: string | null;
  items: OrderItemPersistInput[];
  expiresAt: Date;
}

/**
 * Persists the order and its item snapshots. Must run inside the same
 * transaction as the stock reservation so both commit or roll back together.
 */
export async function insertOrderWithItems(
  client: PoolClient,
  params: InsertOrderParams,
): Promise<Order> {
  const { rows } = await client.query<{ id: string; created_at: Date; expires_at: Date }>(
    `INSERT INTO orders (
       customer_id, customer_email, customer_name, order_status, payment_status,
       currency, delivery_country, subtotal_minor, discount_minor, taxable_amount_minor,
       vat_rate_percentage, vat_minor, total_minor, applied_coupon_code, expires_at
     ) VALUES (
       $1, $2, $3, 'pending_payment', 'unpaid',
       $4, $5, $6, $7, $8,
       $9, $10, $11, $12, $13
     )
     RETURNING id, created_at, expires_at`,
    [
      params.customerId,
      params.customerEmail,
      params.customerName,
      params.currency,
      params.deliveryCountry,
      params.pricing.subtotalMinor,
      params.pricing.discountMinor,
      params.pricing.taxableAmountMinor,
      params.pricing.vatRatePercentage,
      params.pricing.vatMinor,
      params.pricing.totalMinor,
      params.appliedCouponCode,
      params.expiresAt,
    ],
  );

  const orderRow = rows[0];

  for (const item of params.items) {
    await client.query(
      `INSERT INTO order_items (${ORDER_ITEM_COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        orderRow.id,
        item.productId,
        item.productName,
        item.category,
        item.unitPriceMinor,
        item.quantity,
        item.lineSubtotalMinor,
        item.outOfStockWarning ?? false,
        item.stockDecrement,
      ],
    );
  }

  return {
    id: orderRow.id,
    customerId: params.customerId,
    customerEmail: params.customerEmail,
    customerName: params.customerName,
    appliedCouponCode: params.appliedCouponCode,
    items: params.items.map(({ stockDecrement, ...item }) => item),
    pricing: params.pricing,
    orderStatus: "pending_payment",
    paymentStatus: "unpaid",
    createdAt: orderRow.created_at.toISOString(),
    expiresAt: orderRow.expires_at.toISOString(),
  };
}

export interface OrderStateRow {
  id: string;
  customerEmail: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  expiresAt: Date;
}

/**
 * Locks the order row for the duration of the enclosing transaction so
 * concurrent pay/refund requests on the same order cannot race.
 */
export async function lockOrderStateById(
  client: PoolClient,
  id: string,
): Promise<OrderStateRow | null> {
  const { rows } = await client.query<{
    id: string;
    customer_email: string;
    order_status: OrderStatus;
    payment_status: PaymentStatus;
    expires_at: Date;
  }>(
    `SELECT id, customer_email, order_status, payment_status, expires_at
     FROM orders WHERE id = $1 FOR UPDATE`,
    [id],
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    customerEmail: row.customer_email,
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    expiresAt: row.expires_at,
  };
}

export async function markOrderExpired(client: PoolClient, id: string): Promise<void> {
  await client.query(`UPDATE orders SET order_status = 'expired' WHERE id = $1`, [id]);
}

/**
 * Locks and returns the ids of `pending_payment` orders past their
 * `expires_at`, skipping rows already locked by a concurrent worker run so
 * multiple worker instances cannot double-process (and double-restore stock
 * for) the same order.
 */
export async function findExpiredOrderIdsForUpdate(
  client: PoolClient,
  limit: number,
): Promise<string[]> {
  const { rows } = await client.query<{ id: string }>(
    `SELECT id FROM orders
     WHERE order_status = 'pending_payment' AND expires_at <= now()
     ORDER BY expires_at
     FOR UPDATE SKIP LOCKED
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => row.id);
}

export async function markOrderPaymentFailed(client: PoolClient, id: string): Promise<void> {
  await client.query(`UPDATE orders SET payment_status = 'failed' WHERE id = $1`, [id]);
}

export async function markOrderPaid(client: PoolClient, id: string): Promise<void> {
  await client.query(
    `UPDATE orders SET order_status = 'paid', payment_status = 'paid', paid_at = now() WHERE id = $1`,
    [id],
  );
}

export async function markOrderRefunded(client: PoolClient, id: string): Promise<void> {
  await client.query(
    `UPDATE orders SET order_status = 'refunded', payment_status = 'refunded', refunded_at = now() WHERE id = $1`,
    [id],
  );
}

export interface OrderItemStockReservation {
  productId: string;
  stockDecrement: number;
}

/**
 * Reads the actual stock quantity decremented per product for an order
 * (not the ordered `quantity`, which may exceed what was actually taken
 * from stock for a backorder). Used to restore stock exactly when an order
 * is expired or refunded.
 */
export async function findOrderItemStockReservations(
  client: PoolClient,
  orderId: string,
): Promise<OrderItemStockReservation[]> {
  const { rows } = await client.query<{ product_id: string; stock_decrement: number }>(
    `SELECT product_id, stock_decrement FROM order_items WHERE order_id = $1`,
    [orderId],
  );

  return rows.map((row) => ({ productId: row.product_id, stockDecrement: row.stock_decrement }));
}
