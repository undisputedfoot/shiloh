import { EventRegistrationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const eventRegistrationListQueryValidator = paginationQuerySchema.extend({
  status: z.nativeEnum(EventRegistrationStatus).optional(),
  eventId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createEventRegistrationValidator = z
  .object({
    eventId: z.string().uuid(),
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180).optional(),
    phone: z.string().trim().min(7).max(32).optional(),
    notes: z.string().trim().min(2).max(2000).optional(),
    website: z.string().max(200).optional()
  })
  .refine((value) => value.email !== undefined || value.phone !== undefined, {
    message: "Email or phone is required",
    path: ["email"]
  });

export const updateEventRegistrationValidator = z.object({
  status: z.nativeEnum(EventRegistrationStatus)
});
