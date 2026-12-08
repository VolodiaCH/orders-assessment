import type { Customer, Product } from "@orders/shared";
import { closePool, getPool } from "./pool";

/**
 * Mirrors apps/web/src/mock/customers.ts and catalog.ts. Kept inline (rather
 * than imported from apps/web) so the API package has no dependency on the
 * frontend app.
 */
const CUSTOMERS: Customer[] = [
  {
    id: "cust-gb-1",
    name: "Oliver Bennett",
    email: "oliver.bennett@example.co.uk",
    deliveryCountry: "GB",
    orderCurrency: "GBP",
    completedOrdersCount: 4,
    abandonedOrdersCount: 1,
    discountCoupons: [
      { code: "TECH15", expired: false, discountPercentage: 15, category: "electronics" },
      { code: "OLD20", expired: true, discountPercentage: 20, category: null },
    ],
  },
  {
    id: "cust-ie-1",
    name: "Aoife Murphy",
    email: "aoife.murphy@example.ie",
    deliveryCountry: "IE",
    orderCurrency: "EUR",
    completedOrdersCount: 2,
    abandonedOrdersCount: 0,
    discountCoupons: [
      { code: "ALL10", expired: false, discountPercentage: 10, category: null },
      { code: "HOME25", expired: false, discountPercentage: 25, category: "furniture" },
    ],
  },
  {
    id: "cust-gb-2",
    name: "Hannah Patel",
    email: "hannah.patel@example.co.uk",
    deliveryCountry: "GB",
    orderCurrency: "GBP",
    completedOrdersCount: 0,
    abandonedOrdersCount: 2,
    discountCoupons: [],
  },
];

const PRODUCTS: Product[] = [
  {
    id: "prod-desk-1",
    name: "Oak Standing Desk",
    shortDescription: "Solid oak tabletop with quiet dual-motor frame.",
    inStock: 6,
    allowSellingWhenOutOfStock: false,
    category: "furniture",
    priceList: { gbpMinor: 42000, eurMinor: 49000 },
  },
  {
    id: "prod-mech-kb-1",
    name: "Low-Profile Mechanical Keyboard",
    shortDescription: "Wireless tactile switches with USB-C and Bluetooth.",
    inStock: 12,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: { gbpMinor: 12900, eurMinor: 14900 },
  },
  {
    id: "prod-lamp-1",
    name: "Matte Desk Lamp",
    shortDescription: "Warm adjustable LED task light for evening work.",
    inStock: 0,
    allowSellingWhenOutOfStock: true,
    category: "furniture",
    priceList: { gbpMinor: 6500, eurMinor: 7500 },
  },
  {
    id: "prod-cable-1",
    name: "Braided USB-C Cable (2m)",
    shortDescription: "High-speed data and charging cable.",
    inStock: 0,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: { gbpMinor: 1900, eurMinor: 2200 },
  },
  {
    id: "prod-notebook-1",
    name: "Dot Grid Field Notebook",
    shortDescription: "A5 hardcover notebook with 160 heavy pages.",
    inStock: 25,
    allowSellingWhenOutOfStock: false,
    category: null,
    priceList: { gbpMinor: 1400, eurMinor: 1600 },
  },
];

async function seedCustomers(): Promise<void> {
  const pool = getPool();

  for (const customer of CUSTOMERS) {
    await pool.query(
      `INSERT INTO customers
         (id, name, email, delivery_country, order_currency, completed_orders_count, abandoned_orders_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [
        customer.id,
        customer.name,
        customer.email,
        customer.deliveryCountry,
        customer.orderCurrency,
        customer.completedOrdersCount,
        customer.abandonedOrdersCount,
      ]
    );

    for (const coupon of customer.discountCoupons) {
      await pool.query(
        `INSERT INTO customer_coupons (customer_id, code, expired, discount_percentage, category)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (customer_id, code) DO NOTHING`,
        [customer.id, coupon.code, coupon.expired, coupon.discountPercentage, coupon.category]
      );
    }
  }
}

async function seedProducts(): Promise<void> {
  const pool = getPool();

  for (const product of PRODUCTS) {
    await pool.query(
      `INSERT INTO products
         (id, name, short_description, in_stock, allow_selling_when_out_of_stock, category, price_gbp_minor, price_eur_minor)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO NOTHING`,
      [
        product.id,
        product.name,
        product.shortDescription,
        product.inStock,
        product.allowSellingWhenOutOfStock,
        product.category,
        product.priceList.gbpMinor ?? null,
        product.priceList.eurMinor ?? null,
      ]
    );
  }
}

async function seed(): Promise<void> {
  await seedCustomers();
  await seedProducts();
  console.log(`Seeded ${CUSTOMERS.length} customers and ${PRODUCTS.length} products.`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
