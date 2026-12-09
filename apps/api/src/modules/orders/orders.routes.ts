import type { Request } from "express";
import { Router } from "express";
import { ApiError, asyncHandler } from "../../lib/api-error";
import {
  createOrderRequestSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  simulatePaymentRequestSchema,
} from "./orders.schema";
import {
  createOrder,
  getOrderById,
  listOrdersByFilter,
  refundOrder,
  simulateOrderPayment,
} from "./orders.service";

export const ordersRouter = Router();

/**
 * A malformed `:id` can never match an order, so it is reported as the same
 * `ORDER_NOT_FOUND` the lookup itself would raise, rather than a separate
 * `VALIDATION_ERROR`.
 */
function parseOrderIdOrNotFound(req: Request): string {
  const params = orderIdParamSchema.safeParse(req.params);
  if (!params.success) {
    throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${req.params.id}" was not found.`);
  }
  return params.data.id;
}

ordersRouter.post(
  "/orders",
  asyncHandler(async (req, res) => {
    const input = createOrderRequestSchema.parse(req.body);
    const order = await createOrder(input);
    res.status(201).json(order);
  }),
);

ordersRouter.get(
  "/orders",
  asyncHandler(async (req, res) => {
    const query = listOrdersQuerySchema.parse(req.query);
    const orders = await listOrdersByFilter({ customerEmail: query.customerEmail });
    res.json(orders);
  }),
);

ordersRouter.get(
  "/orders/:id",
  asyncHandler(async (req, res) => {
    const id = parseOrderIdOrNotFound(req);
    const order = await getOrderById(id);
    res.json(order);
  }),
);

ordersRouter.post(
  "/orders/:id/pay",
  asyncHandler(async (req, res) => {
    const id = parseOrderIdOrNotFound(req);
    const input = simulatePaymentRequestSchema.parse(req.body);
    const order = await simulateOrderPayment(id, input);
    res.json(order);
  }),
);

ordersRouter.post(
  "/orders/:id/refund",
  asyncHandler(async (req, res) => {
    const id = parseOrderIdOrNotFound(req);
    const order = await refundOrder(id);
    res.json(order);
  }),
);
