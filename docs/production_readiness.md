# Production Readiness

Concrete steps to take this module from its current local/assessment state to production. Each item names what exists today and what changes, without altering the locking/state-machine logic already proven correct by the integration tests — see [`architecture_document.md §6`](architecture_document.md#6-concurrency--worker-guarantees) for why that logic already holds under concurrency and multiple instances.

## 1. Replace polling workers with dedicated processes + a real queue

**Today:** `startExpirationWorker`/`startEmailWorker` run `setInterval` polling loops inside the same process as the API (`apps/api/src/server.ts`, gated by `WORKERS_ENABLED`).

**Production:**
- Extract the two workers into their own deployable process(es) (e.g. a separate container/service) so they scale and restart independently of API instances. No locking-logic change needed — `FOR UPDATE SKIP LOCKED` already makes it safe to run N worker instances concurrently against the same tables.
- Replace fixed-interval DB polling with a real queue (SQS, BullMQ/Redis, Postgres `LISTEN/NOTIFY`, etc.) for push-based dispatch, cutting the latency between "order paid" and "email sent" from up to one poll interval down to near-immediate, and reducing idle polling load at low volume.
- Keep `email_notifications` (or an equivalent durable record) as the source of truth for delivery status even behind a queue, so retries/failure isolation and the `emailStatus` field on `Order` responses are unaffected.

## 2. Real external integrations behind the existing service boundaries

**Today:** `simulateOrderPayment` takes the outcome directly from the request body (`{ outcome: "success" | "failed" }`); `simulateEmailSend` fails randomly per `EMAIL_SIMULATED_FAILURE_RATE`.

**Production:**
- **Payments:** integrate a real PSP/Open Banking provider. Payment outcome must be driven by the provider's webhook/callback (server-to-server, signature-verified), not a client-supplied flag — `POST /orders/:id/pay` as it exists today is a testing seam, not a production endpoint shape. The existing row-locked state-transition logic in `orders.service.ts` (`lockOrderStateById` → check state → mutate) carries over unchanged; only the trigger changes from "client says so" to "webhook says so."
- **Email:** swap `simulateEmailSend` for a real provider (SES, Postmark, etc.) called from inside the same `withSavepoint`-isolated per-notification loop. Retry/backoff semantics (`attempts`, `EMAIL_MAX_ATTEMPTS`, `last_error`) are already in place and provider-agnostic.

## 3. Authentication & authorization on every endpoint

**Today:** there is no authentication. `customerEmail` is accepted as-is from the client on order creation; `GET /orders/:id`, `POST /orders/:id/pay`, and `POST /orders/:id/refund` perform no ownership check at all — the frontend's `order-details` page hides unauthorized orders in the UI, but the API will return/act on them for anyone who has the id.

**Production:**
- Add real authentication (session cookies or JWT) and derive the acting customer's identity from the verified session, never from a request body/query field.
- Enforce ownership server-side on every order-scoped route: `GET /orders/:id`, `POST /orders/:id/pay`, `POST /orders/:id/refund` must 403/404 for a non-owning caller, and `GET /orders?customerEmail=` must ignore the query param in favor of the authenticated identity (or require an admin role to query by arbitrary email).
- Add role-based access for the coupon-management endpoints (`/customers/:id/coupons*`) if those remain self-service vs. admin-only in the real product.

## 4. Idempotency on write endpoints

**Today:** `POST /orders` has no idempotency key. A retried request (flaky network, a double-submit that slips past the frontend's `isActionPending` guard) creates a second order and reserves stock twice. `POST /orders/:id/pay` and `/refund` are incidentally safe against retries today because they're guarded by order *state* (a second `pay` on an already-`paid` order 409s rather than double-processing) — but that's a side effect of the state machine, not a designed idempotency guarantee, and doesn't help `POST /orders`.

**Production:** accept a client-generated idempotency key (header or body field) on `POST /orders`; store it with the created order (unique constraint) and short-circuit a retried request with the same key to return the original order instead of creating a new one.

## 5. DB-backed, time-bound VAT schedules

**Today:** `VAT_RATE_BY_COUNTRY` is a hardcoded map in `@orders/shared` (`GB: 20`, `IE: 23`), with no effective-date handling.

**Production:** move VAT rates into the database with `validFrom`/`validUntil` ranges and a product `taxCategory` (for reduced/zero-rated goods), looked up at order-creation time. The order's persisted `OrderPricingBreakdown` snapshot contract doesn't need to change — only where `getVatRatePercentage` sources its answer from.

## 6. Observability & alerting

**Today:** workers log structured JSON (`console.log`/`console.error`) per batch/item event (`order_expired`, `email_sent`, `email_send_failed`, etc.); there is no metrics export or alerting.

**Production:**
- Ship worker/API logs to a real aggregator (e.g. CloudWatch/Datadog/ELK) and keep the existing structured fields (`worker`, `event`, `orderId`/`notificationId`) as queryable attributes rather than reformatting them.
- Add metrics for: expiration-worker batch size and lag (how far past `expires_at` orders sit before being swept), email failure rate and attempts-exhausted count, and payment/refund error rates by `ApiErrorCode`.
- Alert on: a sustained rise in `email_process_failed`/`order_expire_failed` (indicates a bug, not a transient simulated failure), workers not ticking (process down), and DB pool exhaustion.

## 7. Operational hardening (lower priority, still real)

- `DATABASE_POOL_MAX` (currently a flat default of 10) should be sized against actual instance count × expected concurrency, and `DATABASE_SSL` must be `true` against any managed Postgres provider.
- Case-insensitive uniqueness on `customers.email` (see [`technical_decisions.md`](technical_decisions.md)) before customer creation becomes a real signup flow rather than seed data.
- Horizontal write scale beyond a single Postgres primary (if ever needed) would require revisiting the `FOR UPDATE`-based locking strategy — it is correct and sufficient for a single-primary deployment, which is the explicit assumption it's built on.
