import { z } from "zod";

export const customerIdParamSchema = z.object({
  id: z.string().min(1),
});

export const couponParamSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
});

export const createCouponRequestSchema = z.object({
  code: z.string().trim().min(1, "code is required"),
  discountPercentage: z
    .number()
    .int("discountPercentage must be an integer")
    .min(1, "discountPercentage must be at least 1")
    .max(100, "discountPercentage must be at most 100"),
  category: z.enum(["furniture", "electronics"]).nullable(),
  expired: z.boolean(),
});

export type CreateCouponInput = z.infer<typeof createCouponRequestSchema>;

export const updateCouponRequestSchema = z.object({
  expired: z.boolean(),
});

export type UpdateCouponInput = z.infer<typeof updateCouponRequestSchema>;
