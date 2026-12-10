import type { PoolClient } from "pg";
import type { Product, ProductCategory } from "@orders/shared";
import { getPool } from "../../db/pool";

interface ProductRow {
  id: string;
  name: string;
  short_description: string;
  in_stock: number;
  allow_selling_when_out_of_stock: boolean;
  category: ProductCategory;
  price_gbp_minor: number | null;
  price_eur_minor: number | null;
}

const PRODUCT_COLUMNS = `
  id, name, short_description, in_stock, allow_selling_when_out_of_stock,
  category, price_gbp_minor, price_eur_minor
`;

function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    shortDescription: row.short_description,
    inStock: row.in_stock,
    allowSellingWhenOutOfStock: row.allow_selling_when_out_of_stock,
    category: row.category,
    priceList: {
      gbpMinor: row.price_gbp_minor ?? undefined,
      eurMinor: row.price_eur_minor ?? undefined,
    },
  };
}

export async function listProducts(): Promise<Product[]> {
  const { rows } = await getPool().query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY name`,
  );
  return rows.map(mapProductRow);
}

/**
 * Locks the given product rows within an existing transaction so concurrent
 * order creations cannot oversell the same stock. Rows are locked in
 * ascending id order regardless of the input order, so overlapping
 * multi-product orders can't deadlock by acquiring locks in reverse order.
 */
export async function findProductsByIdsForUpdate(
  productIds: readonly string[],
  client: PoolClient,
): Promise<Product[]> {
  if (productIds.length === 0) {
    return [];
  }

  const { rows } = await client.query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE`,
    [productIds],
  );
  return rows.map(mapProductRow);
}

export async function decrementProductStock(
  client: PoolClient,
  productId: string,
  quantity: number,
): Promise<void> {
  await client.query(
    `UPDATE products SET in_stock = GREATEST(in_stock - $2, 0), updated_at = now() WHERE id = $1`,
    [productId, quantity],
  );
}

/**
 * Restores previously reserved stock when an order is expired or refunded.
 */
export async function restoreProductStock(
  client: PoolClient,
  productId: string,
  quantity: number,
): Promise<void> {
  await client.query(
    `UPDATE products SET in_stock = in_stock + $2, updated_at = now() WHERE id = $1`,
    [productId, quantity],
  );
}
