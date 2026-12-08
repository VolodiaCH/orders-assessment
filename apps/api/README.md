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
