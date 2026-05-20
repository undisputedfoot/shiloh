import { PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const eventListQueryValidator = paginationQuerySchema.extend({
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createEventValidator = z.object({
  title: z.string().trim().min(2).max(180),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().nullable().optional(),
  location: z.string().trim().min(2).max(180),
  description: z.string().trim().min(5).max(4000),
  badge: z.string().trim().max(80).nullable().optional(),
  imageId: z.string().uuid().nullable().optional(),
  registrationEnabled: z.boolean().optional(),
  capacity: z.number().int().positive().nullable().optional(),
  publicationStatus: z.nativeEnum(PublicationStatus).optional()
});

export const updateEventValidator = createEventValidator.partial();
