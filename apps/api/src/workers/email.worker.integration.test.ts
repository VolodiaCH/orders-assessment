import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPool } from "../db/pool";
import { resetDatabase, seedCustomer, seedProduct } from "../test-support/db";
import { createOrder } from "../modules/orders/orders.service";
import { env } from "../config/env";
import { processPendingEmails } from "./email.worker";

const emailRepoMockState = vi.hoisted(() => ({ throwOnNextSentCall: false }));

vi.mock("../config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../config/env")>();
  return { env: { ...actual.env, EMAIL_SIMULATED_FAILURE_RATE: 0.5 } };
});

vi.mock("../modules/notifications/notifications.repository", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../modules/notifications/notifications.repository")>();
  return {
    ...actual,
    markEmailNotificationSent: async (...args: Parameters<typeof actual.markEmailNotificationSent>) => {
      if (emailRepoMockState.throwOnNextSentCall) {
        emailRepoMockState.throwOnNextSentCall = false;
        throw new Error("Simulated unexpected failure recording delivery");
      }
      return actual.markEmailNotificationSent(...args);
    },
  };
});

interface EmailNotificationRow {
  id: string;
  status: string;
  attempts: number;
  last_error: string | null;
  sent_at: Date | null;
}

async function insertPendingNotification(
  orderId: string,
  recipientEmail: string,
  attempts = 0,
): Promise<string> {
  const { rows } = await getPool().query<{ id: string }>(
    `INSERT INTO email_notifications (order_id, recipient_email, attempts) VALUES ($1, $2, $3) RETURNING id`,
    [orderId, recipientEmail, attempts],
  );
  return rows[0].id;
}

async function getNotification(id: string): Promise<EmailNotificationRow> {
  const { rows } = await getPool().query<EmailNotificationRow>(
    `SELECT id, status, attempts, last_error, sent_at FROM email_notifications WHERE id = $1`,
    [id],
  );
  return rows[0];
}

async function getOrderStatuses(orderId: string): Promise<{ orderStatus: string; paymentStatus: string }> {
  const { rows } = await getPool().query<{ order_status: string; payment_status: string }>(
    `SELECT order_status, payment_status FROM orders WHERE id = $1`,
    [orderId],
  );
  return { orderStatus: rows[0].order_status, paymentStatus: rows[0].payment_status };
}

async function seedOrder(): Promise<string> {
  const customer = await seedCustomer(getPool());
  const product = await seedProduct(getPool(), { inStock: 10 });
  const order = await createOrder({
    customerEmail: customer.email,
    items: [{ productId: product.id, quantity: 1 }],
  });
  return order.id;
}

function forceEmailSendSuccess(): void {
  vi.spyOn(Math, "random").mockReturnValue(0.9);
}

function forceEmailSendFailure(): void {
  vi.spyOn(Math, "random").mockReturnValue(0.1);
}

beforeEach(async () => {
  await resetDatabase();
});

afterEach(() => {
  vi.restoreAllMocks();
  emailRepoMockState.throwOnNextSentCall = false;
});

describe("processPendingEmails", () => {
  it("marks a pending notification as sent on successful delivery", async () => {
    const orderId = await seedOrder();
    const notificationId = await insertPendingNotification(orderId, "customer@example.test");
    forceEmailSendSuccess();

    await expect(processPendingEmails()).resolves.toBe(1);

    const notification = await getNotification(notificationId);
    expect(notification.status).toBe("sent");
    expect(notification.attempts).toBe(1);
    expect(notification.last_error).toBeNull();
    expect(notification.sent_at).not.toBeNull();
  });

  it("keeps a temporarily failing notification pending and retryable without touching the parent order, then clears on retry", async () => {
    const orderId = await seedOrder();
    const notificationId = await insertPendingNotification(orderId, "customer@example.test");

    forceEmailSendFailure();
    await expect(processPendingEmails()).resolves.toBe(1);

    let notification = await getNotification(notificationId);
    expect(notification.status).toBe("pending");
    expect(notification.attempts).toBe(1);
    expect(notification.last_error).toBe("Simulated email delivery failure");

    const orderStatuses = await getOrderStatuses(orderId);
    expect(orderStatuses.orderStatus).toBe("pending_payment");
    expect(orderStatuses.paymentStatus).toBe("unpaid");

    forceEmailSendSuccess();
    await expect(processPendingEmails()).resolves.toBe(1);

    notification = await getNotification(notificationId);
    expect(notification.status).toBe("sent");
    expect(notification.attempts).toBe(2);
    expect(notification.last_error).toBeNull();
  });

  it("marks a notification failed once maxAttempts is reached and never reprocesses it", async () => {
    const orderId = await seedOrder();
    const notificationId = await insertPendingNotification(
      orderId,
      "customer@example.test",
      env.EMAIL_MAX_ATTEMPTS - 1,
    );

    forceEmailSendFailure();
    await expect(processPendingEmails()).resolves.toBe(1);

    const notification = await getNotification(notificationId);
    expect(notification.status).toBe("failed");
    expect(notification.attempts).toBe(env.EMAIL_MAX_ATTEMPTS);

    forceEmailSendSuccess();
    await expect(processPendingEmails()).resolves.toBe(0);

    const unchanged = await getNotification(notificationId);
    expect(unchanged.status).toBe("failed");
    expect(unchanged.attempts).toBe(env.EMAIL_MAX_ATTEMPTS);
  });

  it("isolates one notification's unexpected failure so another valid notification in the same batch still succeeds", async () => {
    const firstOrderId = await seedOrder();
    const secondOrderId = await seedOrder();
    const firstNotificationId = await insertPendingNotification(firstOrderId, "first@example.test");
    const secondNotificationId = await insertPendingNotification(secondOrderId, "second@example.test");

    forceEmailSendSuccess();
    emailRepoMockState.throwOnNextSentCall = true;

    await expect(processPendingEmails()).resolves.toBe(1);

    const first = await getNotification(firstNotificationId);
    expect(first.status).toBe("pending");
    expect(first.attempts).toBe(0);

    const second = await getNotification(secondNotificationId);
    expect(second.status).toBe("sent");
    expect(second.attempts).toBe(1);
  });
});
