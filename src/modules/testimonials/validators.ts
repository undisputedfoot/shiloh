import { PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const testimonialListQueryValidator = paginationQuerySchema.extend({
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createTestimonialValidator = z.object({
  authorName: z.string().trim().min(2).max(120),
  memberSince: z.string().trim().max(20).nullable().optional(),
  text: z.string().trim().min(5).max(4000),
  publicationStatus: z.nativeEnum(PublicationStatus).optional()
});

export const updateTestimonialValidator = createTestimonialValidator.partial();
