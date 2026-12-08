// apps/api/src/app.ts
import express from "express";
import cors from "cors";
import { errorHandler, notFoundHandler } from "./lib/api-error";
import { healthRouter } from "./modules/health/health.routes";
import { customersRouter } from "./modules/customers/customers.routes";
import { productsRouter } from "./modules/products/products.routes";
import { ordersRouter } from "./modules/orders/orders.routes";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use(healthRouter);
  app.use(customersRouter);
  app.use(productsRouter);
  app.use(ordersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
