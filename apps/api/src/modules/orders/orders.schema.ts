import { z } from "zod";

export const orderItemInputSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  quantity: z.number().int("quantity must be an integer").min(1, "quantity must be at least 1"),
});

export const createOrderRequestSchema = z.object({
  customerEmail: z.string().email("customerEmail must be a valid email address"),
  items: z.array(orderItemInputSchema).min(1, "At least one item is required"),
  couponCode: z.string().trim().min(1).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderRequestSchema>;

export const orderIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listOrdersQuerySchema = z.object({
  customerEmail: z.string().email().optional(),
});

export const simulatePaymentRequestSchema = z.object({
  outcome: z.enum(["success", "failed"]),
});

export type SimulatePaymentInput = z.infer<typeof simulatePaymentRequestSchema>;
