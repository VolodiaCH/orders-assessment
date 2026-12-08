import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  DATABASE_SSL: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  PORT: z.coerce.number().int().positive().default(4000),
  WORKERS_ENABLED: z
    .string()
    .optional()
    .transform((value) => value !== "false"),
  EXPIRATION_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(10_000),
  EMAIL_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(10_000),
  EMAIL_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
  EMAIL_SIMULATED_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
