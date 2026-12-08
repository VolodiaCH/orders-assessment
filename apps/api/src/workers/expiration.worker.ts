import { env } from "../config/env";
import { getPool } from "../db/pool";
import { withSavepoint, withTransaction } from "../db/transaction";
import { findExpiredOrderIdsForUpdate, markOrderExpired } from "../modules/orders/orders.repository";
import { restoreStockForOrder } from "../modules/orders/orders.service";
import { startIntervalWorker, type WorkerHandle } from "./worker-scheduler";

const EXPIRATION_BATCH_SIZE = 50;

/**
 * Single pass: locks (`FOR UPDATE SKIP LOCKED`) a batch of `pending_payment`
 * orders past their `expires_at`, restores each order's reserved stock via
 * the same `restoreStockForOrder` helper used by the payment/refund flows,
 * and transitions them to `expired`. Each order is processed under its own
 * SAVEPOINT (see `withSavepoint`) so one failing order is logged and skipped
 * — left `pending_payment` for a later retry — without rolling back, or
 * blocking, the rest of the batch.
 */
export async function processExpiredOrders(): Promise<number> {
  return withTransaction(getPool(), async (client) => {
    const orderIds = await findExpiredOrderIdsForUpdate(client, EXPIRATION_BATCH_SIZE);

    let processed = 0;
    for (const orderId of orderIds) {
      try {
        await withSavepoint(client, async () => {
          await restoreStockForOrder(client, orderId);
          await markOrderExpired(client, orderId);
        });
        console.log(JSON.stringify({ worker: "expiration", event: "order_expired", orderId }));
        processed += 1;
      } catch (error) {
        console.error(
          JSON.stringify({
            worker: "expiration",
            event: "order_expire_failed",
            orderId,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    }

    return processed;
  });
}

let handle: WorkerHandle | undefined;

export function startExpirationWorker(): void {
  if (handle) {
    return;
  }

  handle = startIntervalWorker({
    name: "expiration",
    intervalMs: env.EXPIRATION_WORKER_INTERVAL_MS,
    run: async () => {
      const count = await processExpiredOrders();
      if (count > 0) {
        console.log(JSON.stringify({ worker: "expiration", event: "batch_processed", count }));
      }
    },
  });

  console.log(
    JSON.stringify({
      worker: "expiration",
      event: "started",
      intervalMs: env.EXPIRATION_WORKER_INTERVAL_MS,
    }),
  );
}

export function stopExpirationWorker(): void {
  handle?.stop();
  handle = undefined;
}
