// apps/api/src/server.ts
import { env } from "./config/env";
import { createApp } from "./app";
import { closePool } from "./db/pool";
import { startExpirationWorker, stopExpirationWorker } from "./workers/expiration.worker";
import { startEmailWorker, stopEmailWorker } from "./workers/email.worker";

const app = createApp();

if (env.WORKERS_ENABLED) {
  startExpirationWorker();
  startEmailWorker();
}

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  console.log(`Received ${signal}, shutting down...`);

  if (env.WORKERS_ENABLED) {
    stopExpirationWorker();
    stopEmailWorker();
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));
  await closePool();

  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
