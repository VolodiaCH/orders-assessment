import { config } from "dotenv";
import path from "node:path";
import { Pool } from "pg";

/**
 * Runs once before the whole test run (vitest `globalSetup`), in its own
 * process, so it needs its own env load independent of `vitest-setup-env.ts`.
 * Applies any pending migrations to the test database so `pnpm test` works
 * without a manual migrate step, as long as the database itself already
 * exists (one-time `pnpm db:test:create`).
 */
export default async function setup(): Promise<void> {
  config({ path: path.join(__dirname, "../../.env.test"), override: true });

  const { runMigrations } = await import("../db/migrate");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }
}
