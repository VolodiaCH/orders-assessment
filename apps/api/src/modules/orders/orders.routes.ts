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
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${req.params.id}" was not found.`);
    }

    const order = await getOrderById(params.data.id);
    res.json(order);
  }),
);

ordersRouter.post(
  "/orders/:id/pay",
  asyncHandler(async (req, res) => {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${req.params.id}" was not found.`);
    }

    const input = simulatePaymentRequestSchema.parse(req.body);
    const order = await simulateOrderPayment(params.data.id, input);
    res.json(order);
  }),
);

ordersRouter.post(
  "/orders/:id/refund",
  asyncHandler(async (req, res) => {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      throw new ApiError(404, "ORDER_NOT_FOUND", `Order "${req.params.id}" was not found.`);
    }

    const order = await refundOrder(params.data.id);
    res.json(order);
  }),
);
