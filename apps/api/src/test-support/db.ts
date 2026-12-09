import type { Pool, PoolClient } from "pg";
import type { Customer, DiscountCoupon, Product } from "@orders/shared";
import { getPool } from "../db/pool";

/**
 * Wipes every data table (but not `schema_migrations`) so each test starts
 * from a clean slate. `CASCADE` clears dependents (coupons, orders, items,
 * email notifications) regardless of table order.
 */
export async function resetDatabase(pool: Pool = getPool()): Promise<void> {
  await pool.query(`
    TRUNCATE TABLE customers, products, orders
    RESTART IDENTITY CASCADE
  `);
}

export interface SeedCustomerOptions {
  id?: string;
  name?: string;
  email?: string;
  deliveryCountry?: Customer["deliveryCountry"];
  orderCurrency?: Customer["orderCurrency"];
  discountCoupons?: DiscountCoupon[];
}

let customerSequence = 0;
let productSequence = 0;

export async function seedCustomer(
  executor: Pool | PoolClient,
  options: SeedCustomerOptions = {},
): Promise<Customer> {
  customerSequence += 1;
  const id = options.id ?? `test-customer-${customerSequence}`;
  const deliveryCountry = options.deliveryCountry ?? "GB";
  const orderCurrency = options.orderCurrency ?? (deliveryCountry === "GB" ? "GBP" : "EUR");
  const customer: Customer = {
    id,
    name: options.name ?? "Test Customer",
    email: options.email ?? `${id}@example.test`,
    deliveryCountry,
    orderCurrency,
    completedOrdersCount: 0,
    abandonedOrdersCount: 0,
    discountCoupons: options.discountCoupons ?? [],
  };

  await executor.query(
    `INSERT INTO customers (id, name, email, delivery_country, order_currency)
     VALUES ($1, $2, $3, $4, $5)`,
    [customer.id, customer.name, customer.email, customer.deliveryCountry, customer.orderCurrency],
  );

  for (const coupon of customer.discountCoupons) {
    await executor.query(
      `INSERT INTO customer_coupons (customer_id, code, expired, discount_percentage, category)
       VALUES ($1, $2, $3, $4, $5)`,
      [customer.id, coupon.code, coupon.expired, coupon.discountPercentage, coupon.category],
    );
  }

  return customer;
}

export interface SeedProductOptions {
  id?: string;
  name?: string;
  inStock?: number;
  allowSellingWhenOutOfStock?: boolean;
  category?: Product["category"];
  gbpMinor?: number;
  eurMinor?: number;
}

export async function seedProduct(
  executor: Pool | PoolClient,
  options: SeedProductOptions = {},
): Promise<Product> {
  productSequence += 1;
  const id = options.id ?? `test-product-${productSequence}`;
  const product: Product = {
    id,
    name: options.name ?? "Test Product",
    shortDescription: "Seeded for tests.",
    inStock: options.inStock ?? 10,
    allowSellingWhenOutOfStock: options.allowSellingWhenOutOfStock ?? false,
    category: options.category ?? "electronics",
    priceList: {
      gbpMinor: options.gbpMinor ?? 1000,
      eurMinor: options.eurMinor ?? 1200,
    },
  };

  await executor.query(
    `INSERT INTO products
       (id, name, short_description, in_stock, allow_selling_when_out_of_stock, category, price_gbp_minor, price_eur_minor)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      product.id,
      product.name,
      product.shortDescription,
      product.inStock,
      product.allowSellingWhenOutOfStock,
      product.category,
      product.priceList.gbpMinor ?? null,
      product.priceList.eurMinor ?? null,
    ],
  );

  return product;
}

export async function getProductStockById(
  executor: Pool | PoolClient,
  productId: string,
): Promise<number> {
  const { rows } = await executor.query<{ in_stock: number }>(
    `SELECT in_stock FROM products WHERE id = $1`,
    [productId],
  );
  return rows[0].in_stock;
}
