import { MediaKind } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const mediaListQueryValidator = paginationQuerySchema.extend({
  kind: z.nativeEnum(MediaKind).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const uploadMetadataValidator = z.object({
  altText: z.string().trim().min(1).max(180).optional()
});
