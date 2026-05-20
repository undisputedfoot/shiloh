import { PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const serviceListQueryValidator = paginationQuerySchema.extend({
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createServiceValidator = z.object({
  day: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(160),
  time: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(2000),
  sortOrder: z.number().int().min(0).optional(),
  publicationStatus: z.nativeEnum(PublicationStatus).optional()
});

export const updateServiceValidator = createServiceValidator.partial();
