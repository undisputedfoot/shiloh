import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { MediaController } from "./controller";
import { MediaRepository } from "./repository";
import { mediaListQuerySchema, mediaListResponseSchema, mediaResponseSchema } from "./schemas";
import { MediaService } from "./service";

export const mediaRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new MediaController(new MediaService(new MediaRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];

  fastify.get(
    "/api/admin/media",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: mediaListQuerySchema, response: { 200: mediaListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/media/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: mediaResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.post(
    "/api/admin/media",
    { preHandler: canWrite, schema: { tags: ["admin"], response: { 201: mediaResponseSchema } } },
    controller.upload.bind(controller)
  );
  fastify.delete(
    "/api/admin/media/:id",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
