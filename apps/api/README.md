# @orders/api

## Database setup

1. Start Postgres (from the repo root): `docker compose up -d`
2. Copy the env template: `cp apps/api/.env.example apps/api/.env`
3. Run migrations: `pnpm --filter @orders/api db:migrate`
4. Seed initial data: `pnpm --filter @orders/api db:seed`

Both `db:migrate` and `db:seed` are safe to re-run — migrations track what's
already applied in a `schema_migrations` table, and the seed script upserts
with `ON CONFLICT ... DO NOTHING`.

Migration files live in `src/db/migrations/` as plain numbered `.sql` files,
applied in filename order.

## Tests

1. Copy the test env template (once): `cp apps/api/.env.test.example apps/api/.env.test`
2. Create the test database (once, with Postgres running): `pnpm --filter @orders/api db:test:create`
3. Run the suite: `pnpm --filter @orders/api test` (or `pnpm test` from the repo root)

Tests run against a separate `orders_db_test` database on the same Postgres
instance, so they never touch your dev/seed data. Migrations are applied to
it automatically before the run. Integration tests reset the relevant tables
between tests (`src/test-support/db.ts`); they run against a real Postgres
instance rather than mocking the database.

`pnpm test:watch` reruns on file changes.
