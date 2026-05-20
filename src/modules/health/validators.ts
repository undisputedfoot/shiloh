import { z } from "zod";

export const healthStatusSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  uptimeSeconds: z.number().nonnegative(),
  timestamp: z.string().datetime()
});

export const readinessStatusSchema = healthStatusSchema.extend({
  database: z.literal("ok")
});
