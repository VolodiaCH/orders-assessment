# Orders Assessment

An orders module: product catalog, cart, order creation with server-side pricing/VAT/stock validation, simulated payment, 10-minute order expiration, async confirmation email with retries, and full refunds.

- **Architecture, concurrency model, and scope boundaries:** [`docs/architecture_document.md`](docs/architecture_document.md)
- **Domain rules & engineering conventions:** [`docs/business_rules_conventions.md`](docs/business_rules_conventions.md)
- **Key decisions, assumptions & known limitations:** [`docs/technical_decisions.md`](docs/technical_decisions.md)
- **What's needed to run this in production:** [`docs/production_readiness.md`](docs/production_readiness.md)
- **How AI tools were used on this project:** [`docs/ai_assisted_development.md`](docs/ai_assisted_development.md)

## Project layout

```
apps/api       @orders/api     Express REST API + background workers (expiration, email)
apps/web       @orders/web     React/Vite frontend
packages/shared @orders/shared Pure domain types, pricing/VAT, stock-status logic (no I/O)
docs/                          Architecture & process documentation
```

`@orders/shared` is imported by both apps and imports neither — see [§5 of the architecture doc](docs/architecture_document.md#5-monorepo-package-boundaries).

## Prerequisites

- Node.js 20+ (developed against Node 22)
- [pnpm](https://pnpm.io/) (this is a pnpm workspace — `pnpm-workspace.yaml` covers `apps/*` and `packages/*`)
- Docker (for Postgres via `docker-compose.yml`), or a local Postgres instance

## Setup & Local Run

1. **Install dependencies** (from the repo root):

   ```
   pnpm install
   ```

2. **Start Postgres:**

   ```
   docker compose up -d
   ```

   This starts `postgres:16-alpine`, exposed on `localhost:5433` (user `orders_user`, db `orders_db` — see `docker-compose.yml`).

3. **Configure environment files:**

   ```
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```

   The defaults in `apps/api/.env.example` already match `docker-compose.yml` and need no edits for local use. Notable API vars (`apps/api/src/config/env.ts`): `WORKERS_ENABLED` (default `true`), `EXPIRATION_WORKER_INTERVAL_MS` / `EMAIL_WORKER_INTERVAL_MS` (poll interval, default `10000`ms each), `EMAIL_MAX_ATTEMPTS` (default `3`), `EMAIL_SIMULATED_FAILURE_RATE` (default `0`, i.e. emails always "succeed").

4. **Run migrations and seed data:**

   ```
   pnpm --filter @orders/api db:migrate
   pnpm --filter @orders/api db:seed
   ```

   Both are safe to re-run (migrations are tracked in a `schema_migrations` table; the seed upserts with `ON CONFLICT ... DO NOTHING`). Seed data includes 3 customers (e.g. `oliver.bennett@example.co.uk`, GBP, with coupon `TECH15`) and 5 products, including one backorderable (`Matte Desk Lamp`, 0 in stock, `allowSellingWhenOutOfStock: true`) and one hard-blocked out of stock (`Braided USB-C Cable`) — see `apps/api/src/db/seed.ts`.

5. **Run the API** (background workers start in-process since `WORKERS_ENABLED=true`):

   ```
   pnpm dev:api
   ```

   Listens on `http://localhost:4000` (`PORT` in `apps/api/.env`).

6. **Run the frontend** (separate terminal):

   ```
   pnpm dev:web
   ```

   Vite dev server on `http://localhost:5173`, calling the API at `VITE_API_URL` (`apps/web/.env`, defaults to `http://localhost:4000`).

7. **Build everything** (dependency order: shared → api → web):
   ```
   pnpm build
   ```

## Tests

Integration tests run against a real Postgres database (a separate `orders_db_test`), not mocks.

1. Copy the test env template (once):
   ```
   cp apps/api/.env.test.example apps/api/.env.test
   ```
2. Create the test database (once, with Postgres running):
   ```
   pnpm --filter @orders/api db:test:create
   ```
3. Run the suite:
   ```
   pnpm test
   ```
   (equivalent to `pnpm --filter @orders/api test`). Migrations are applied to the test database automatically before the run (`src/test-support/vitest-global-setup.ts`); tables are reset between tests. Use `pnpm --filter @orders/api test:watch` to rerun on file changes.

`@orders/shared`'s pure pricing/stock logic is unit-tested independently (`packages/shared/src/**/*.test.ts`) and runs as part of the same `pnpm test` / each package's own `test` script.
