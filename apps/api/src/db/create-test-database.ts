import { config } from "dotenv";
import path from "node:path";
import { Client } from "pg";

config({ path: path.join(__dirname, "../../.env.test"), override: true });

/**
 * One-time local setup: creates the `orders_db_test` database used by
 * `pnpm test` (see vitest.config.ts), connecting to the `postgres`
 * maintenance database on the same server/credentials. Safe to re-run.
 */
async function createTestDatabase(): Promise<void> {
  const testDatabaseUrl = new URL(process.env.DATABASE_URL ?? "");
  const databaseName = testDatabaseUrl.pathname.replace(/^\//, "");
  if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
    throw new Error(`Refusing to create database with unexpected name "${databaseName}".`);
  }
  testDatabaseUrl.pathname = "/postgres";

  const client = new Client({ connectionString: testDatabaseUrl.toString() });
  await client.connect();
  try {
    await client.query(`CREATE DATABASE "${databaseName}"`);
    console.log(`Created database "${databaseName}".`);
  } catch (error) {
    if ((error as { code?: string }).code === "42P04") {
      console.log(`Database "${databaseName}" already exists.`);
    } else {
      throw error;
    }
  } finally {
    await client.end();
  }
}

createTestDatabase().catch((error) => {
  console.error("Failed to create test database:", error);
  process.exitCode = 1;
});
