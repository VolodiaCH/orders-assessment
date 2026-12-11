# Architecture — Orders Module

## 1. Scope & Stack

- **In scope:** Orders module (order creation, payment simulation, 10-minute expiration, async order confirmation email, full refund, order management).
- **Out of scope:** Full user authentication/RBAC, customer/product CRUD management, real PSP/Open Banking integrations, real email delivery, cloud infrastructure provisioning.
- **Stack:**
  - **Frontend (`apps/web`, `@orders/web`):** React, TypeScript, Vite, Tailwind CSS, React Router.
  - **Backend (`apps/api`, `@orders/api`):** Node.js, TypeScript, Express, background workers.
  - **Database:** PostgreSQL, accessed via `pg` (no ORM).
  - **Shared (`packages/shared`, `@orders/shared`):** Domain types, DTOs, formatting utilities (`formatMinorToCurrency`), pure pricing/VAT formulas, and stock-status rules.

## 2. High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (apps/web)"]
    Web["React UI (Container / View)"]
    LS[("localStorage (Session & Cart)")]
  end

  subgraph Backend["Backend (apps/api)"]
    API["REST API"]
    ExpWorker["Expiration Worker (10m TTL)"]
    MailWorker["Email Worker (Async + Retries)"]
  end

  subgraph Data
    PG[("PostgreSQL")]
  end

  subgraph External["Simulated Locally / External in Prod"]
    PaySim["Payment / Open Banking"]
    MailSim["Email Provider"]
  end

  Web <-->|"Encapsulated in Context"| LS
  Web -->|"HTTP JSON"| API
  API <-->|"Transactions & Row Locks"| PG
  ExpWorker <-->|"Poll: expires_at <= now()"| PG
  MailWorker <-->|"Poll: status = pending"| PG
  API -.->|"Simulate Pay / Refund"| PaySim
  MailWorker -.->|"Simulate Send"| MailSim
```

There is no message broker. The "queue" is the `email_notifications` table itself: `createOrder`/`simulateOrderPayment` write a `pending` row in the same transaction as the order mutation, and the email worker polls that table on an interval. See [§6](#6-concurrency--worker-guarantees) for why polling + row locks is sufficient at this scale and what changes at production scale.

## 3. Component Boundaries & Responsibilities

- **Web UI (`apps/web`):**
  - Pages follow a container (`index.tsx`) + presentational (`*View.tsx`) split — `index.tsx` owns data fetching, loading/error state, and handlers; `*View.tsx` is pure rendering with no business logic.
  - `CustomerContext`, `CartContext`, and `OrdersContext` encapsulate all `localStorage` access and all API calls; components never touch `localStorage` or `fetch` directly.
  - Context provider and consumer-hook files are split (`context/*.tsx` exports only the Provider; `context/*-context.ts` holds `createContext`; `hooks/use-*.ts` holds the `useContext` hook) to satisfy `react-refresh/only-export-components`.
  - Uses `@orders/shared` pricing/stock helpers only for client-side previews (cart totals, backorder warnings) — these are estimates for UX, never authoritative. The API recomputes everything server-side and ignores any price/total the client might send.
- **Shared Package (`packages/shared`):**
  - Single source of truth for TypeScript contracts (`Order`, `Product`, `Customer`, DTOs), currency formatting, and the deterministic pricing/VAT/stock-status formulas.
  - Must remain pure: no React, Express, `pg`, or `localStorage` imports. This is what lets the same pricing/stock logic run identically in the browser (for instant previews) and on the server (for authoritative calculation) without drift.
- **REST API (`apps/api`):**
  - Thin Express routers (`*.routes.ts`) parse/validate input with Zod and delegate to services; services own transactions and business rules; repositories (`*.repository.ts`) own SQL.
  - Authoritative source of truth for product prices, customer/coupon validation, stock checks/reservations, VAT calculation, and immutable order snapshots.
  - Key invariants are backed at the DB layer, not just in application code — e.g. `customer_coupons.discount_percentage` has a `CHECK (... BETWEEN 1 AND 100)` constraint, so an out-of-range coupon can't be persisted even by a bug upstream of the check in `customers.service.ts`.
- **PostgreSQL:**
  - Persistent store for customers, products, orders, order item snapshots (including `stock_decrement`, see [§6.4](#64-backorders-stock_decrement-vs-quantity)), and `email_notifications` jobs.
- **Expiration Worker (`workers/expiration.worker.ts`):**
  - Polls every `EXPIRATION_WORKER_INTERVAL_MS` (default 10s) for `pending_payment` orders past `expires_at`, restores their reserved stock, and marks them `expired` — independent of any browser/client session, and correct across API restarts since all state lives in Postgres.
- **Email Worker (`workers/email.worker.ts`):**
  - Polls every `EMAIL_WORKER_INTERVAL_MS` (default 10s) for `pending` notification jobs, simulates delivery, and records the outcome — without ever touching the parent order's `paid` status.

## 4. Order & Payment State Machine

Tracked separately to decouple order lifecycle from payment outcomes:

- `orderStatus`: `pending_payment` | `paid` | `expired` | `refunded`
- `paymentStatus`: `unpaid` | `failed` | `paid` | `refunded`

```mermaid
stateDiagram-v2
  [*] --> pending_payment : Create Order (paymentStatus: unpaid)
  pending_payment --> pending_payment : Failed Payment (paymentStatus: failed)
  pending_payment --> paid : Paid (paymentStatus: paid, enqueue email)
  pending_payment --> expired : 10m Elapsed (restore stock)
  paid --> refunded : Full Refund (paymentStatus: refunded, restore stock)
```

**Lazy expiration on pay:** `simulateOrderPayment` locks the order row and checks `expires_at` itself before acting — if a `pending_payment` order is found past expiry (the background worker hasn't swept it yet), it is expired and stock restored inline, then the payment is rejected with `ORDER_EXPIRED`. This guarantees a client can never pay an order that should already be expired, regardless of worker polling cadence.

**Email delivery is not part of this state machine.** `emailStatus` (`pending` | `sent` | `failed`) is tracked per-order as a read-only annotation on the `Order` response, sourced from the latest `email_notifications` row. A failed or still-pending email never blocks, rolls back, or is reflected in `orderStatus`/`paymentStatus` — see [§6.3](#63-email-worker-savepoint-isolated-retries).

## 5. Monorepo Package Boundaries

```
packages/shared  (@orders/shared)   — pure domain logic, no I/O
       ↑                ↑
apps/api (@orders/api)  apps/web (@orders/web)
```

- `@orders/shared` has no dependents _within_ the backend/frontend boundary — it is imported by both but imports neither. This is what keeps pricing/VAT/stock-status math identical between the client's instant preview and the server's authoritative calculation.
- `@orders/api` and `@orders/web` do not import from each other. All cross-boundary communication is HTTP + JSON, typed by the shared `Order`/`Product`/`Customer`/`*Request`/`*Response` interfaces.
- Dependency direction is enforced structurally (package boundaries + what each package's `package.json` dependencies allow), not by a lint rule — `@orders/shared`'s own code has no framework imports to violate it with.
- Build order follows the dependency graph: `pnpm build` runs `@orders/shared` → `@orders/api` → `@orders/web` (root `package.json`).

## 6. Concurrency & Worker Guarantees

All concurrency control is standard Postgres row-locking inside explicit transactions — no in-memory mutexes, no external lock service. This is deliberate: it's correct across multiple API/worker instances and survives process restarts, which an in-memory lock would not. It is covered by integration tests that run genuinely concurrent requests against a real Postgres instance (`orders.concurrency.integration.test.ts`, `expiration.worker.integration.test.ts`, `email.worker.integration.test.ts`), not mocks.

### 6.1 Order creation: `FOR UPDATE` with deterministic lock order

`createOrder` locks every product row referenced by the cart with `SELECT ... WHERE id = ANY($1) ORDER BY id FOR UPDATE` (`products.repository.ts`) before checking stock and decrementing it, all inside one transaction. Two guarantees fall out of this:

- **No overselling:** a second concurrent order for the same last unit blocks on the row lock until the first transaction commits or rolls back, then re-reads the now-updated `in_stock` and is correctly rejected as out of stock.
- **No deadlocks on overlapping multi-item orders:** locks are always acquired in ascending product-`id` order, regardless of the order items appear in the request. Without this, order A locking `[productX, productY]` and concurrent order B locking `[productY, productX]` could deadlock each acquiring one lock and waiting on the other. Sorting by `id` first means every transaction acquires overlapping locks in the same order, so one always waits behind the other instead of circularly blocking.

### 6.2 Pay / refund: row lock on the order itself

`simulateOrderPayment` and `refundOrder` both start by locking the single order row (`lockOrderStateById` → `SELECT ... FOR UPDATE`) before reading its status. This serializes concurrent pay/pay, pay/refund, and refund/refund attempts on the same order: the second transaction blocks until the first commits, then sees the already-updated status and is rejected with `409` rather than double-processing (double-enqueueing an email, double-restoring stock, etc.).

### 6.3 Email worker: `SKIP LOCKED` + per-item `SAVEPOINT`

`processPendingEmails` and `processExpiredOrders` both follow the same pattern, in one transaction per batch:

1. Select a batch with `FOR UPDATE SKIP LOCKED` (`findPendingEmailNotificationsForUpdate` / `findExpiredOrderIdsForUpdate`). `SKIP LOCKED` means if a second worker instance runs concurrently (or a previous slow run overlaps), it skips rows already locked by the first instead of blocking on them — so **running multiple worker instances for horizontal scale is safe without any extra coordination**, and no job is ever processed twice.
2. Process each row in the batch under its own `SAVEPOINT` (`withSavepoint`). This matters because once a query errors inside a Postgres transaction, every subsequent statement on that transaction fails until a rollback — so without a savepoint, one bad row would silently poison every other row in the batch. On error, only that savepoint is rolled back; the transaction (and its locks on the rest of the batch) stays alive, the error is logged, and the loop moves to the next row.

Critically, the email worker's failure handling only ever updates the `email_notifications` row (`status`/`attempts`/`last_error`) — it never touches the parent `orders` row. A `paid` order's status can't be corrupted or rolled back by email delivery failing, retrying, or eventually being marked `failed` after `EMAIL_MAX_ATTEMPTS`. `simulateEmailSend`'s failure rate is driven entirely by `EMAIL_SIMULATED_FAILURE_RATE` (default `0`, i.e. always succeeds), so retry/isolation behavior is exercised in tests by setting that env var rather than by any special test-only code path.

### 6.4 Backorders: `stock_decrement` vs. `quantity`

A product with `allowSellingWhenOutOfStock: true` can be ordered for more than `inStock` (a backorder). `decrementProductStock` clamps the actual decrement with `GREATEST(in_stock - quantity, 0)`, so stock never goes negative. The order-creation flow computes and persists that _same_ clamped amount per item as `order_items.stock_decrement` (`Math.min(product.inStock, quantity)` in `orders.service.ts`), separately from the customer-facing `quantity`.

This is what `restoreStockForOrder` restores on expiration/refund — never `quantity`. If it restored `quantity` instead, a backorder of 5 units against 2 in stock would restore 5 units on expiry, inflating `in_stock` by 3 units that were never actually reserved. `stock_decrement` is persisted (not recomputed later) specifically so the restore is exact regardless of any stock changes that happen in between. A DB `CHECK (stock_decrement >= 0 AND stock_decrement <= quantity)` constraint backs this invariant.

### 6.5 Transaction helpers

`withTransaction` (BEGIN/COMMIT/ROLLBACK + client release) and `withSavepoint` (SAVEPOINT/RELEASE/ROLLBACK TO) in `db/transaction.ts` centralize this boilerplate so every service/worker entry point uses the same pattern rather than hand-rolling it per call site.

## 7. What's Implemented, Simulated, and Needed for Production

| Area           | This implementation                                                                                                                                                                                                    | Production requirement                                                                                                                                                                                                                                     |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Payment        | `POST /orders/:id/pay { outcome: "success" \| "failed" }` — caller picks the outcome directly                                                                                                                          | Real PSP/Open Banking integration behind the same service boundary; outcome driven by a provider webhook/callback, not a client-supplied flag                                                                                                              |
| Email delivery | `simulateEmailSend()` — random failure via `EMAIL_SIMULATED_FAILURE_RATE`, no real send                                                                                                                                | Real provider (SES/Postmark/etc.) behind the same `email_notifications` job table and worker loop; failure/retry semantics carry over unchanged                                                                                                            |
| Workers        | Single Node process, `setInterval` polling (`worker-scheduler.ts`), started in-process with the API via `WORKERS_ENABLED`                                                                                              | Separate deployable worker process(es); `FOR UPDATE SKIP LOCKED` already makes polling safe with multiple instances, but a production system would likely move to a real queue (SQS/BullMQ/etc.) for push-based dispatch instead of fixed-interval polling |
| Auth           | None — `customerEmail` is taken as given by the client; ownership of an order is checked only in the frontend (see [§8](#8-trade-offs--intentional-scope-boundaries))                                                  | Real authentication (session/JWT) + server-side authorization on every `/orders` and `/customers` endpoint, scoped to the authenticated customer                                                                                                           |
| Idempotency    | None on `POST /orders` or `POST /orders/:id/pay` — a retried request creates a second order / re-runs the pay attempt (the latter is harmless since it's guarded by order state, but a duplicate `createOrder` is not) | Idempotency keys on write endpoints (client-generated, stored and checked server-side) so retried requests from flaky networks don't double-create orders                                                                                                  |
| Tax rates      | Hardcoded `VAT_RATE_BY_COUNTRY` map in `@orders/shared` for 2 countries                                                                                                                                                | DB-backed rates with `validFrom`/`validUntil` and product `taxCategory`, without changing the `OrderPricingBreakdown` snapshot contract                                                                                                                    |
| Data layer     | Raw SQL via `pg`, hand-written migrations                                                                                                                                                                              | Same approach scales fine; would add read replicas / connection pool tuning under real load, not a framework change                                                                                                                                        |
| Observability  | `console.log`/`console.error` with structured JSON payloads per worker event                                                                                                                                           | Real log aggregation + metrics/alerting on worker batch sizes, failure rates, and expired/refunded volumes                                                                                                                                                 |

## 8. Trade-offs & Intentional Scope Boundaries

These are deliberate choices for this assessment's scope, not oversights:

- **Test coverage prioritizes invariants over breadth.** The test suite (unit tests in `@orders/shared`, integration tests in `@orders/api` run against a real Postgres database — see `apps/api/README.md`) is deliberately concentrated on the domain invariants most likely to break silently and expensively: no overselling, no lock-order deadlocks, exactly-once pay/refund/expire under concurrency, exact backorder stock restoration, and email failures never leaking into order state. It does not chase a coverage percentage, and does not duplicate coverage of straightforward CRUD paths (customers/coupons, product listing) that carry little domain risk.
- **No separate frontend unit test suite.** `apps/web` has no Vitest/RTL suite. Given the fixed time budget, testing effort was spent on the backend's concurrency and financial-correctness invariants (where a silent bug is costly and hard to catch by inspection), rather than on frontend component tests. The frontend's architecture (container/view split, isolated contexts) is structured to make manual verification straightforward and would be the natural next place to add tests.
- **Order ownership check is client-side only.** `order-details/index.tsx` compares `order.customerEmail` against the signed-in customer's email and renders `forbidden` if they don't match, but `GET /orders/:id` itself returns the order to anyone who requests it by ID — there is no server-side authorization. This is explicitly out of scope because there is no real authentication system to authorize against yet (see [§7](#7-whats-implemented-simulated-and-needed-for-production)); the check exists only to give a correct UX for the happy path, not as a security boundary.
- **Cart clears whenever the resolved customer identity changes, but never on initial page load.** `CartProvider` records a baseline customer id (`currentCustomer?.id ?? null`) the first time `CustomerProvider` finishes resolving who's signed in (`isLoadingCustomers` turns `false`, after `CustomerContext` has already restored any stored session from `localStorage`), and only clears `items` on subsequent changes to that id — which covers signing in from anonymous, switching to a different customer, and signing out back to anonymous. A page refresh while already signed in does not clear the cart, since the restored session is the baseline, not a change from it. This avoids one customer's cart silently leaking into another customer's session on a shared machine, at the cost of losing an anonymous/guest cart on sign-in — an acceptable trade given there's no server-side cart to merge against.
- **Deterministic product lock ordering** (ascending `id`) is a correctness requirement, not a style choice — see [§6.1](#61-order-creation-for-update-with-deterministic-lock-order). It's called out here because it's easy to "simplify away" in a refactor without realizing it prevents a deadlock.
- **Full refunds only; no partial refunds or partial payments.** The state machine and `refundOrder` only support refunding a `paid` order in full. Partial refunds would require per-item refund state and a different pricing-snapshot reconciliation, which is explicitly out of scope.
- **Single-process workers started in-app** (`WORKERS_ENABLED` flag in `server.ts`) rather than a separate deployable process. Acceptable for local/demo running; the `FOR UPDATE SKIP LOCKED` design already means splitting them into their own process(es) later requires no change to the locking logic, only to how they're started.
