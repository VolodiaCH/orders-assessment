import { Router } from "express";
import type { HealthCheckResponse } from "@orders/shared";
import { checkDatabaseHealth } from "../../db/pool";
import { asyncHandler } from "../../lib/api-error";

export const healthRouter = Router();

healthRouter.get(
  "/health",
  asyncHandler(async (_req, res) => {
    const isDatabaseUp = await checkDatabaseHealth();

    const body: HealthCheckResponse = {
      status: isDatabaseUp ? "ok" : "error",
      database: isDatabaseUp ? "up" : "down",
    };

    res.status(isDatabaseUp ? 200 : 503).json(body);
  }),
);
