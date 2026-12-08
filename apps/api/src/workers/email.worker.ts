import { env } from "../config/env";
import { getPool } from "../db/pool";
import { withSavepoint, withTransaction } from "../db/transaction";
import {
  findPendingEmailNotificationsForUpdate,
  markEmailNotificationSent,
  recordEmailNotificationFailure,
} from "../modules/notifications/notifications.repository";
import { startIntervalWorker, type WorkerHandle } from "./worker-scheduler";

const EMAIL_BATCH_SIZE = 50;

export interface SimulatedEmailResult {
  success: boolean;
  error?: string;
}

/**
 * Simulates delivering the order confirmation email. Failure is driven by
 * `EMAIL_SIMULATED_FAILURE_RATE` (0 by default, i.e. always succeeds) so
 * failure isolation and retry behavior can be exercised by setting that env
 * var without touching worker logic.
 */
export function simulateEmailSend(): SimulatedEmailResult {
  if (Math.random() < env.EMAIL_SIMULATED_FAILURE_RATE) {
    return { success: false, error: "Simulated email delivery failure" };
  }
  return { success: true };
}

/**
 * Single pass: locks (`FOR UPDATE SKIP LOCKED`) a batch of pending
 * notification jobs below `EMAIL_MAX_ATTEMPTS`, simulates sending each, and
 * records the outcome. A failure only ever updates the `email_notifications`
 * row (status/attempts/last_error) — it never touches the parent order, so a
 * paid order's status can't be rolled back or corrupted by email delivery
 * failures. Each notification is processed under its own SAVEPOINT (see
 * `withSavepoint`) so an unexpected error recording one job's outcome is
 * logged and skipped — left for a later retry — without rolling back, or
 * blocking, the rest of the batch. Exported standalone from the interval
 * scheduler for testing.
 */
export async function processPendingEmails(): Promise<number> {
  return withTransaction(getPool(), async (client) => {
    const notifications = await findPendingEmailNotificationsForUpdate(
      client,
      env.EMAIL_MAX_ATTEMPTS,
      EMAIL_BATCH_SIZE,
    );

    let processed = 0;
    for (const notification of notifications) {
      try {
        await withSavepoint(client, async () => {
          const result = simulateEmailSend();

          if (result.success) {
            await markEmailNotificationSent(client, notification.id);
            console.log(
              JSON.stringify({
                worker: "email",
                event: "email_sent",
                notificationId: notification.id,
                orderId: notification.orderId,
              }),
            );
          } else {
            await recordEmailNotificationFailure(
              client,
              notification.id,
              result.error ?? "Unknown error",
              env.EMAIL_MAX_ATTEMPTS,
            );
            console.error(
              JSON.stringify({
                worker: "email",
                event: "email_send_failed",
                notificationId: notification.id,
                orderId: notification.orderId,
                attempt: notification.attempts + 1,
                error: result.error,
              }),
            );
          }
        });
        processed += 1;
      } catch (error) {
        console.error(
          JSON.stringify({
            worker: "email",
            event: "email_process_failed",
            notificationId: notification.id,
            orderId: notification.orderId,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    }

    return processed;
  });
}

let handle: WorkerHandle | undefined;

export function startEmailWorker(): void {
  if (handle) {
    return;
  }

  handle = startIntervalWorker({
    name: "email",
    intervalMs: env.EMAIL_WORKER_INTERVAL_MS,
    run: async () => {
      const count = await processPendingEmails();
      if (count > 0) {
        console.log(JSON.stringify({ worker: "email", event: "batch_processed", count }));
      }
    },
  });

  console.log(
    JSON.stringify({ worker: "email", event: "started", intervalMs: env.EMAIL_WORKER_INTERVAL_MS }),
  );
}

export function stopEmailWorker(): void {
  handle?.stop();
  handle = undefined;
}
