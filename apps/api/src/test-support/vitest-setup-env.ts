import { config } from "dotenv";
import path from "node:path";

// Loaded via vitest.config.ts `setupFiles`, before any test file's own
// imports run — so `../config/env.ts` (loaded transitively through
// `db/pool.ts`) picks up the test DATABASE_URL instead of dev's `.env`.
config({ path: path.join(__dirname, "../../.env.test"), override: true });
