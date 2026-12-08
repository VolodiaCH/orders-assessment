import type { Pool, PoolClient } from "pg";

/**
 * Runs `fn` inside a BEGIN/COMMIT transaction, rolling back and releasing the
 * client on any error. Centralizes the boilerplate previously repeated across
 * order operations (create, pay, refund).
 */
export async function withTransaction<T>(
  pool: Pool,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
