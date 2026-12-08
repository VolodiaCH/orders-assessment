import type { PoolClient } from "pg";
import type { EmailNotificationStatus } from "@orders/shared";
import { getPool } from "../../db/pool";

/**
 * Enqueues an order confirmation email as a pending notification job. Actual
 * delivery is handled asynchronously by the email worker, so this never
 * blocks or fails the payment response.
 */
export async function enqueueOrderConfirmationEmail(
  client: PoolClient,
  orderId: string,
  recipientEmail: string,
): Promise<void> {
  await client.query(
    `INSERT INTO email_notifications (order_id, recipient_email) VALUES ($1, $2)`,
    [orderId, recipientEmail],
  );
}

/**
 * Returns the most recent notification status per order id, for annotating
 * order responses with their confirmation email status.
 */
export async function findLatestEmailStatusesByOrderIds(
  orderIds: readonly string[],
): Promise<Map<string, EmailNotificationStatus>> {
  if (orderIds.length === 0) {
    return new Map();
  }

  const { rows } = await getPool().query<{
    order_id: string;
    status: EmailNotificationStatus;
  }>(
    `SELECT DISTINCT ON (order_id) order_id, status
     FROM email_notifications
     WHERE order_id = ANY($1)
     ORDER BY order_id, created_at DESC`,
    [orderIds],
  );

  return new Map(rows.map((row) => [row.order_id, row.status]));
}

export interface PendingEmailNotification {
  id: string;
  orderId: string;
  recipientEmail: string;
  attempts: number;
}

/**
 * Locks and returns pending notification jobs eligible for a send attempt
 * (below `maxAttempts`), skipping rows already locked by a concurrent worker
 * run so multiple worker instances cannot send the same email twice.
 */
export async function findPendingEmailNotificationsForUpdate(
  client: PoolClient,
  maxAttempts: number,
  limit: number,
): Promise<PendingEmailNotification[]> {
  const { rows } = await client.query<{
    id: string;
    order_id: string;
    recipient_email: string;
    attempts: number;
  }>(
    `SELECT id, order_id, recipient_email, attempts
     FROM email_notifications
     WHERE status = 'pending' AND attempts < $1
     ORDER BY created_at
     FOR UPDATE SKIP LOCKED
     LIMIT $2`,
    [maxAttempts, limit],
  );

  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    recipientEmail: row.recipient_email,
    attempts: row.attempts,
  }));
}

/**
 * Marks a notification job as delivered. Never touches the parent order —
 * email delivery outcomes must stay isolated from `paid` order status.
 */
export async function markEmailNotificationSent(client: PoolClient, id: string): Promise<void> {
  await client.query(
    `UPDATE email_notifications
     SET status = 'sent', sent_at = now(), attempts = attempts + 1, last_error = NULL
     WHERE id = $1`,
    [id],
  );
}

/**
 * Records a failed send attempt. Stays `pending` (retryable) until
 * `maxAttempts` is reached, at which point it is marked `failed` —
 * independent of and never mutating the parent order's paid status.
 */
export async function recordEmailNotificationFailure(
  client: PoolClient,
  id: string,
  error: string,
  maxAttempts: number,
): Promise<void> {
  await client.query(
    `UPDATE email_notifications
     SET attempts = attempts + 1,
         last_error = $2,
         status = CASE WHEN attempts + 1 >= $3 THEN 'failed' ELSE 'pending' END
     WHERE id = $1`,
    [id, error, maxAttempts],
  );
}
