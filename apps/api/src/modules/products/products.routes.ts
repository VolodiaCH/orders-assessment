import { Router } from "express";
import { asyncHandler } from "../../lib/api-error";
import { listProducts } from "./products.repository";

export const productsRouter = Router();

productsRouter.get(
  "/products",
  asyncHandler(async (_req, res) => {
    const products = await listProducts();
    res.json(products);
  }),
);
