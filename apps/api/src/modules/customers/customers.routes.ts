import { Router } from "express";
import { asyncHandler } from "../../lib/api-error";
import { listCustomersWithCoupons } from "./customers.repository";
import { addCustomerCoupon, removeCustomerCoupon, setCustomerCouponExpired } from "./customers.service";
import {
  couponParamSchema,
  createCouponRequestSchema,
  customerIdParamSchema,
  updateCouponRequestSchema,
} from "./customers.schema";

export const customersRouter = Router();

customersRouter.get(
  "/customers",
  asyncHandler(async (_req, res) => {
    const customers = await listCustomersWithCoupons();
    res.json(customers);
  }),
);

customersRouter.post(
  "/customers/:id/coupons",
  asyncHandler(async (req, res) => {
    const params = customerIdParamSchema.parse(req.params);
    const input = createCouponRequestSchema.parse(req.body);
    const customer = await addCustomerCoupon(params.id, input);
    res.status(201).json(customer);
  }),
);

customersRouter.patch(
  "/customers/:id/coupons/:code",
  asyncHandler(async (req, res) => {
    const params = couponParamSchema.parse(req.params);
    const input = updateCouponRequestSchema.parse(req.body);
    const customer = await setCustomerCouponExpired(params.id, params.code, input.expired);
    res.json(customer);
  }),
);

customersRouter.delete(
  "/customers/:id/coupons/:code",
  asyncHandler(async (req, res) => {
    const params = couponParamSchema.parse(req.params);
    const customer = await removeCustomerCoupon(params.id, params.code);
    res.json(customer);
  }),
);
