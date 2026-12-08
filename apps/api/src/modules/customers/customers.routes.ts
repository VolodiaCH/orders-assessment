import { Router } from "express";
import { asyncHandler } from "../../lib/api-error";
import { listCustomersWithCoupons } from "./customers.repository";

export const customersRouter = Router();

customersRouter.get(
  "/customers",
  asyncHandler(async (_req, res) => {
    const customers = await listCustomersWithCoupons();
    res.json(customers);
  }),
);
