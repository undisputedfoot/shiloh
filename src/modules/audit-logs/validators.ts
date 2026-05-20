import { AuditAction } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";
import { env } from "../../config/env";

const auditFilters = {
  action: z.nativeEnum(AuditAction).optional(),
  entityType: z.string().trim().min(1).max(120).optional(),
  entityId: z.string().trim().min(1).max(120).optional(),
  userId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
};

export const auditLogListQueryValidator = paginationQuerySchema.extend(auditFilters);

export const auditLogExportQueryValidator = z.object({
  ...auditFilters,
  limit: z.coerce.number().int().positive().max(env.AUDIT_EXPORT_MAX_ROWS).default(env.AUDIT_EXPORT_MAX_ROWS)
});
