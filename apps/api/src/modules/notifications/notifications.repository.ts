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
