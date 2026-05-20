import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { idParamSchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { AuditLogsController } from "./controller";
import { AuditLogsRepository } from "./repository";
import {
  auditLogExportQuerySchema,
  auditLogExportResponseSchema,
  auditLogListQuerySchema,
  auditLogListResponseSchema,
  auditLogResponseSchema
} from "./schemas";
import { AuditLogsService } from "./service";

export const auditLogsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new AuditLogsController(new AuditLogsService(new AuditLogsRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth, requireRoles([UserRole.SUPER_ADMIN])];
  const canExport = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN])];

  fastify.get(
    "/api/admin/audit-logs",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: auditLogListQuerySchema, response: { 200: auditLogListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.post(
    "/api/admin/audit-logs/export",
    { preHandler: canExport, schema: { tags: ["admin"], querystring: auditLogExportQuerySchema, response: { 200: auditLogExportResponseSchema } } },
    controller.export.bind(controller)
  );
  fastify.get(
    "/api/admin/audit-logs/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: auditLogResponseSchema } } },
    controller.get.bind(controller)
  );
};
