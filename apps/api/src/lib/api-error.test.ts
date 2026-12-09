import type { Response } from "express";
import { ZodError, z } from "zod";
import { describe, expect, it, vi } from "vitest";
import { ApiError, errorHandler } from "./api-error";

function mockResponse(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response;
}

describe("errorHandler", () => {
  it("maps an ApiError to its status code and body", () => {
    const res = mockResponse();
    const error = new ApiError(409, "OUT_OF_STOCK", "Product is out of stock.");

    errorHandler(error, {} as never, res, (() => {}) as never);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: "OUT_OF_STOCK", message: "Product is out of stock.", details: undefined },
    });
  });

  it("maps a ZodError to a 400 validation error", () => {
    const res = mockResponse();
    const zodError = z.object({ quantity: z.number() }).safeParse({ quantity: "oops" })
      .error as ZodError;

    errorHandler(zodError, {} as never, res, (() => {}) as never);

    expect(res.status).toHaveBeenCalledWith(400);
    const [body] = (res.json as unknown as { mock: { calls: [{ error: { code: string } }][] } })
      .mock.calls[0];
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("maps an unknown error to a 500 without leaking its message", () => {
    const res = mockResponse();

    errorHandler(new Error("db connection string leaked here"), {} as never, res, (() => {}) as never);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    });
  });
});
