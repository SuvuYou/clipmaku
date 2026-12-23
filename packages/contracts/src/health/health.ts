import { z } from "zod";

export const HealthCheck = z.enum(["ok", "down"]);

export type HealthCheck = z.infer<typeof HealthCheck>;

export const HealthResponse = z.object({
  status: HealthCheck,
  checks: z.object({
    postgres: HealthCheck,
    redis: HealthCheck,
  }),
});

export type HealthResponse = z.infer<typeof HealthResponse>;
