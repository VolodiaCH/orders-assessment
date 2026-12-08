import type { PoolClient } from "pg";
import type {
  DeliveryCountry,
  Order,
  OrderCurrency,
  OrderItemSnapshot,
  OrderPricingBreakdown,
  OrderStatus,
  PaymentStatus,
  ProductCategory,
} from "@orders/shared";
import { getPool } from "../../db/pool";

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
}

const ORDER_COLUMNS = `
  id, customer_id, customer_email, customer_name, order_status, payment_status,
  currency, delivery_country, subtotal_minor, discount_minor, taxable_amount_minor,
  vat_rate_percentage, vat_minor, total_minor, applied_coupon_code, created_at, expires_at
`;

const ORDER_ITEM_COLUMNS = `
  order_id, product_id, product_name, category, unit_price_minor,
  quantity, line_subtotal_minor, out_of_stock_warning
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

function mapOrderRow(row: OrderRow, items: OrderItemSnapshot[]): Order {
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

  return orderRows.map((row) => mapOrderRow(row, itemsByOrderId.get(row.id) ?? []));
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

export interface InsertOrderParams {
  customerId: string;
  customerEmail: string;
  customerName: string;
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  pricing: OrderPricingBreakdown;
  appliedCouponCode: string | null;
  items: OrderItemSnapshot[];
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
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        orderRow.id,
        item.productId,
        item.productName,
        item.category,
        item.unitPriceMinor,
        item.quantity,
        item.lineSubtotalMinor,
        item.outOfStockWarning ?? false,
      ],
    );
  }

  return {
    id: orderRow.id,
    customerId: params.customerId,
    customerEmail: params.customerEmail,
    customerName: params.customerName,
    appliedCouponCode: params.appliedCouponCode,
    items: params.items,
    pricing: params.pricing,
    orderStatus: "pending_payment",
    paymentStatus: "unpaid",
    createdAt: orderRow.created_at.toISOString(),
    expiresAt: orderRow.expires_at.toISOString(),
  };
}
