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

/**
 * Runs `fn` under a SAVEPOINT so a failure isolates to this unit of work
 * instead of aborting the enclosing transaction. Needed for worker batches:
 * a plain try/catch around a query does not help, because once Postgres
 * errors inside a transaction, every subsequent statement on that
 * transaction fails until a ROLLBACK (TO SAVEPOINT) — so without this, one
 * bad row would poison the rest of the batch. On error the savepoint is
 * rolled back (undoing only `fn`'s writes) and the error is rethrown so the
 * caller can log it and move on to the next item while keeping the
 * transaction (and its row locks) alive.
 */
export async function withSavepoint<T>(client: PoolClient, fn: () => Promise<T>): Promise<T> {
  await client.query("SAVEPOINT worker_item");
  try {
    const result = await fn();
    await client.query("RELEASE SAVEPOINT worker_item");
    return result;
  } catch (error) {
    await client.query("ROLLBACK TO SAVEPOINT worker_item");
    throw error;
  }
}
