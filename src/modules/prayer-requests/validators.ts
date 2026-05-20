import { PrayerStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const prayerRequestListQueryValidator = paginationQuerySchema.extend({
  status: z.nativeEnum(PrayerStatus).optional(),
  assignedToId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createPrayerRequestValidator = z.object({
  firstName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(180).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  requestText: z.string().trim().min(10).max(4000),
  isConfidential: z.boolean().optional(),
  wantsContact: z.boolean().optional(),
  website: z.string().max(200).optional()
});

export const updatePrayerRequestValidator = z
  .object({
    status: z.nativeEnum(PrayerStatus).optional(),
    assignedToId: z.string().uuid().nullable().optional()
  })
  .refine((value) => value.status !== undefined || value.assignedToId !== undefined, {
    message: "At least one workflow field is required"
  });
