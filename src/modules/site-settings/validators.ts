import { z } from "zod";

const jsonValueValidator: z.ZodType<unknown> = z.unknown().refine((value) => {
  try {
    JSON.stringify(value);
    return true;
  } catch {
    return false;
  }
}, "Value must be JSON serializable");

export const siteSettingKeyValidator = z
  .string()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9_.-]+$/i, "Key can only contain letters, numbers, dots, dashes, and underscores");

export const createSiteSettingValidator = z.object({
  key: siteSettingKeyValidator,
  value: jsonValueValidator,
  description: z.string().max(500).optional()
});

export const updateSiteSettingValidator = z.object({
  value: jsonValueValidator.optional(),
  description: z.string().max(500).nullable().optional()
});
