# Architecture — Orders Module

## 1. Scope & Stack
- **In scope:** Orders module (order creation, payment simulation, 10-minute expiration, async order confirmation email, full refund, order management).
- **Out of scope:** Full user authentication/RBAC, customer/product CRUD management, real PSP/Open Banking integrations, real email delivery, cloud infrastructure provisioning.
- **Stack:**
  - **Frontend (`apps/web`):** React, TypeScript, Vite, Tailwind CSS, React Router.
  - **Backend (`apps/api`):** Node.js, TypeScript, Express, background workers.
  - **Database:** PostgreSQL (`@orders/api` + workers).
  - **Shared (`packages/shared`):** `@orders/shared` — domain types, DTOs, formatting utilities (`formatMinorToCurrency`), and pure pricing/VAT calculation formulas.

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
    Queue["Job Queue / DB Polling"]
  end

  subgraph External["Simulated Locally / External in Prod"]
    PaySim["Payment / Open Banking"]
    MailSim["Email Provider"]
  end

  Web <-->|"Encapsulated in Context"| LS
  Web -->|"HTTP JSON"| API
  API <-->|"Transactions & Locks"| PG
  API -->|"Enqueue / Schedule"| Queue
  ExpWorker <-->|"Scan expires_at <= now()"| PG
  MailWorker <-->|"Consume & Retry"| Queue
  API -.->|"Simulate Pay / Refund"| PaySim
  MailWorker -.->|"Send Confirmation"| MailSim
```

## 3. Component Boundaries & Responsibilities
- **Web UI (`apps/web`):**
  - Uses container (`index.tsx`) + presentational (`*View.tsx`) pattern for pages.
  - Client state (`CustomerContext`, `CartContext`) encapsulates `localStorage` persistence; UI components never read/write `localStorage` directly.
  - Contexts and hooks are strictly split across separate files (`react-refresh/only-export-components`).
  - Uses `@orders/shared` pricing helpers strictly for client-side estimates/previews.
- **Shared Package (`packages/shared`):**
  - Single source of truth for TypeScript contracts, DTOs, currency formatting, and deterministic pricing/VAT formulas.
  - Must remain stateless and free of I/O, framework dependencies, or database/HTTP concerns.
- **REST API (`apps/api`):**
  - Authoritative source of truth for product prices, customer/coupon validation, stock checks/reservations, VAT calculation, and immutable order snapshots.
  - Never trusts pricing or tax totals sent from the client.
- **PostgreSQL:**
  - Persistent store for customers, products, orders, order items, pricing/VAT snapshots, stock reservations, `expires_at`, and notification jobs.
- **Expiration Worker:**
  - Periodically marks `pending_payment` orders with `expires_at <= now()` as `expired` and restores reserved stock, independent of browser/client sessions and across restarts.
- **Email Worker:**
  - Processes order confirmation email jobs asynchronously after payment completion without blocking the payment response or altering `paid` order/payment status on delivery failure.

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

| Current `orderStatus` | Current `paymentStatus` | Action | Next `orderStatus` | Next `paymentStatus` | Side Effects & Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(new)* | *(new)* | `POST /orders` | `pending_payment` | `unpaid` | Validate customer/coupon/stock, persist snapshot, reserve stock, set `expires_at` |
| `pending_payment` | `unpaid` / `failed` | Simulate success | `paid` | `paid` | Enqueue confirmation email job |
| `pending_payment` | `unpaid` / `failed` | Simulate failure | `pending_payment` | `failed` | Order remains payable until `expires_at` |
| `pending_payment` | `unpaid` / `failed` | `expires_at <= now()` | `expired` | *(unchanged)* | Worker expires order & restores stock |
| `paid` | `paid` | `POST /orders/:id/refund` | `refunded` | `refunded` | Full refund only; restores stock |
| `expired` / `refunded` | any | Pay / Refund | *(unchanged)* | *(unchanged)* | Rejected (`409 Conflict`) |

## 5. Production Evolution Path (Extensibility Requirements)
Current implementation is an MVP designed to evolve cleanly without rewrites:
1. **Multi-instance safety:** Worker loops and stock updates must rely on database transactions / row-level locking (`FOR UPDATE SKIP LOCKED`) or idempotent state transitions rather than in-memory locks.
2. **Tax configuration evolution:** VAT rates are isolated in configuration maps today and should cleanly extend to DB-backed rates, `validFrom`/`validUntil` effective dates, and product `taxCategory` without changing order snapshot contracts.
3. **External integrations:** Payment/refund and email delivery are behind clear service/worker boundaries so simulated adapters can be swapped for real PSP/Open Banking and email providers.