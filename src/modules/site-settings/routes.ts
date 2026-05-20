import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { SiteSettingsController } from "./controller";
import { SiteSettingsRepository } from "./repository";
import {
  siteSettingBodySchema,
  siteSettingResponseSchema,
  siteSettingUpdateBodySchema,
  siteSettingsListResponseSchema
} from "./schemas";
import { SiteSettingsService } from "./service";

export const siteSettingsRoutes: FastifyPluginAsync = async (fastify) => {
  const repository = new SiteSettingsRepository(fastify.prisma);
  const audit = new AuditService(fastify.prisma);
  const service = new SiteSettingsService(repository, audit);
  const controller = new SiteSettingsController(service);
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];

  fastify.get(
    "/api/admin/site-settings",
    { preHandler: canRead, schema: { tags: ["admin"], response: { 200: siteSettingsListResponseSchema } } },
    controller.list.bind(controller)
  );

  fastify.get(
    "/api/admin/site-settings/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: siteSettingResponseSchema } } },
    controller.get.bind(controller)
  );

  fastify.post(
    "/api/admin/site-settings",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], body: siteSettingBodySchema, response: { 201: siteSettingResponseSchema } }
    },
    controller.create.bind(controller)
  );

  fastify.put(
    "/api/admin/site-settings/:id",
    {
      preHandler: canWrite,
      schema: {
        tags: ["admin"],
        params: idParamSchema,
        body: siteSettingUpdateBodySchema,
        response: { 200: siteSettingResponseSchema }
      }
    },
    controller.update.bind(controller)
  );

  fastify.delete(
    "/api/admin/site-settings/:id",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
