import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema, paginationQuerySchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { ServicesController } from "./controller";
import { ServicesRepository } from "./repository";
import { serviceBodySchema, serviceListResponseSchema, serviceResponseSchema, serviceUpdateBodySchema } from "./schemas";
import { ServicesService } from "./service";

export const servicesRoutes: FastifyPluginAsync = async (fastify) => {
  const repository = new ServicesRepository(fastify.prisma);
  const service = new ServicesService(repository, new AuditService(fastify.prisma));
  const controller = new ServicesController(service);
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];

  fastify.get("/api/admin/services", { preHandler: canRead, schema: { tags: ["admin"], querystring: paginationQuerySchema, response: { 200: serviceListResponseSchema } } }, controller.list.bind(controller));
  fastify.get("/api/admin/services/:id", { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: serviceResponseSchema } } }, controller.get.bind(controller));
  fastify.post("/api/admin/services", { preHandler: canWrite, schema: { tags: ["admin"], body: serviceBodySchema, response: { 201: serviceResponseSchema } } }, controller.create.bind(controller));
  fastify.put("/api/admin/services/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, body: serviceUpdateBodySchema, response: { 200: serviceResponseSchema } } }, controller.update.bind(controller));
  fastify.delete("/api/admin/services/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } }, controller.delete.bind(controller));
};
