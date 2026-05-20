import { ContactStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const contactMessageListQueryValidator = paginationQuerySchema.extend({
  status: z.nativeEnum(ContactStatus).optional(),
  assignedToId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const createContactMessageValidator = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().min(2).max(160).optional(),
  message: z.string().trim().min(10).max(4000),
  website: z.string().max(200).optional()
});

export const updateContactMessageValidator = z
  .object({
    status: z.nativeEnum(ContactStatus).optional(),
    assignedToId: z.string().uuid().nullable().optional()
  })
  .refine((value) => value.status !== undefined || value.assignedToId !== undefined, {
    message: "At least one workflow field is required"
  });
