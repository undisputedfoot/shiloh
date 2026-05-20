import { UserRole } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";
import { strongPasswordSchema } from "../auth/validators";

export const userListQueryValidator = paginationQuerySchema.extend({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().min(1).max(160).optional()
});

export const createUserValidator = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: strongPasswordSchema,
  role: z.nativeEnum(UserRole),
  isActive: z.boolean().optional()
});

export const updateUserValidator = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional()
});

export const resetUserPasswordValidator = z.object({
  newPassword: strongPasswordSchema,
  revokeSessions: z.boolean().default(true)
});
