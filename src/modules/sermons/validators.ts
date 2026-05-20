import { PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const sermonListQueryValidator = paginationQuerySchema.extend({
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(1).max(80).optional()
});

export const createSermonValidator = z.object({
  title: z.string().trim().min(2).max(180),
  speaker: z.string().trim().min(2).max(120),
  preachedAt: z.coerce.date().nullable().optional(),
  durationSeconds: z.number().int().positive().nullable().optional(),
  categoryId: z.string().uuid(),
  description: z.string().trim().max(4000).nullable().optional(),
  videoUrl: z.string().url().nullable().optional(),
  audioMediaId: z.string().uuid().nullable().optional(),
  thumbnailId: z.string().uuid().nullable().optional(),
  publicationStatus: z.nativeEnum(PublicationStatus).optional()
});

export const updateSermonValidator = createSermonValidator.partial();
