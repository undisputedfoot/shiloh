import { PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const leaderListQueryValidator = paginationQuerySchema.extend({
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createLeaderValidator = z.object({
  name: z.string().trim().min(2).max(160),
  title: z.string().trim().min(2).max(160),
  bio: z.string().trim().max(5000).nullable().optional(),
  ministryArea: z.string().trim().max(160).nullable().optional(),
  photoId: z.string().uuid().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  publicationStatus: z.nativeEnum(PublicationStatus).optional()
});

export const updateLeaderValidator = createLeaderValidator.partial();
