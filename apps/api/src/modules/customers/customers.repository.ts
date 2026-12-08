import type { Pool, PoolClient } from "pg";
import type {
  Customer,
  DeliveryCountry,
  DiscountCoupon,
  OrderCurrency,
  ProductCategory,
} from "@orders/shared";
import { getPool } from "../../db/pool";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  delivery_country: DeliveryCountry;
  order_currency: OrderCurrency;
  completed_orders_count: number;
  abandoned_orders_count: number;
}

interface CouponRow {
  customer_id: string;
  code: string;
  expired: boolean;
  discount_percentage: number;
  category: ProductCategory;
}

const CUSTOMER_COLUMNS = `
  id, name, email, delivery_country, order_currency,
  completed_orders_count, abandoned_orders_count
`;

const COUPON_COLUMNS = `customer_id, code, expired, discount_percentage, category`;

function mapCustomerRow(row: CustomerRow): Omit<Customer, "discountCoupons"> {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    deliveryCountry: row.delivery_country,
    orderCurrency: row.order_currency,
    completedOrdersCount: row.completed_orders_count,
    abandonedOrdersCount: row.abandoned_orders_count,
  };
}

function mapCouponRow(row: CouponRow): DiscountCoupon {
  return {
    code: row.code,
    expired: row.expired,
    discountPercentage: row.discount_percentage,
    category: row.category,
  };
}

export async function listCustomersWithCoupons(): Promise<Customer[]> {
  const pool = getPool();

  const [customersResult, couponsResult] = await Promise.all([
    pool.query<CustomerRow>(`SELECT ${CUSTOMER_COLUMNS} FROM customers ORDER BY name`),
    pool.query<CouponRow>(`SELECT ${COUPON_COLUMNS} FROM customer_coupons ORDER BY id`),
  ]);

  const couponsByCustomerId = new Map<string, DiscountCoupon[]>();
  for (const row of couponsResult.rows) {
    const coupons = couponsByCustomerId.get(row.customer_id) ?? [];
    coupons.push(mapCouponRow(row));
    couponsByCustomerId.set(row.customer_id, coupons);
  }

  return customersResult.rows.map((row) => ({
    ...mapCustomerRow(row),
    discountCoupons: couponsByCustomerId.get(row.id) ?? [],
  }));
}

export async function findCustomerByEmail(
  email: string,
  client: Pool | PoolClient = getPool(),
): Promise<Customer | null> {
  const customerResult = await client.query<CustomerRow>(
    `SELECT ${CUSTOMER_COLUMNS} FROM customers WHERE lower(email) = lower($1)`,
    [email],
  );

  const row = customerResult.rows[0];
  if (!row) {
    return null;
  }

  const couponsResult = await client.query<CouponRow>(
    `SELECT ${COUPON_COLUMNS} FROM customer_coupons WHERE customer_id = $1`,
    [row.id],
  );

  return {
    ...mapCustomerRow(row),
    discountCoupons: couponsResult.rows.map(mapCouponRow),
  };
}

export async function findCustomerById(
  id: string,
  client: Pool | PoolClient = getPool(),
): Promise<Customer | null> {
  const customerResult = await client.query<CustomerRow>(
    `SELECT ${CUSTOMER_COLUMNS} FROM customers WHERE id = $1`,
    [id],
  );

  const row = customerResult.rows[0];
  if (!row) {
    return null;
  }

  const couponsResult = await client.query<CouponRow>(
    `SELECT ${COUPON_COLUMNS} FROM customer_coupons WHERE customer_id = $1`,
    [row.id],
  );

  return {
    ...mapCustomerRow(row),
    discountCoupons: couponsResult.rows.map(mapCouponRow),
  };
}

export interface InsertCouponInput {
  code: string;
  discountPercentage: number;
  category: ProductCategory;
  expired: boolean;
}

export async function insertCustomerCoupon(
  customerId: string,
  coupon: InsertCouponInput,
): Promise<void> {
  await getPool().query(
    `INSERT INTO customer_coupons (customer_id, code, expired, discount_percentage, category)
     VALUES ($1, $2, $3, $4, $5)`,
    [customerId, coupon.code, coupon.expired, coupon.discountPercentage, coupon.category],
  );
}

export async function updateCustomerCouponExpired(
  customerId: string,
  code: string,
  expired: boolean,
): Promise<boolean> {
  const result = await getPool().query(
    `UPDATE customer_coupons SET expired = $3
     WHERE customer_id = $1 AND upper(code) = upper($2)`,
    [customerId, code, expired],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteCustomerCoupon(customerId: string, code: string): Promise<boolean> {
  const result = await getPool().query(
    `DELETE FROM customer_coupons WHERE customer_id = $1 AND upper(code) = upper($2)`,
    [customerId, code],
  );
  return (result.rowCount ?? 0) > 0;
}
