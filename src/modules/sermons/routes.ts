import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema, paginationQuerySchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { SermonsController } from "./controller";
import { SermonsRepository } from "./repository";
import { sermonBodySchema, sermonListResponseSchema, sermonResponseSchema, sermonUpdateBodySchema } from "./schemas";
import { SermonsService } from "./service";

export const sermonsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new SermonsController(new SermonsService(new SermonsRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  fastify.get("/api/public/sermons", { schema: { tags: ["public"], querystring: paginationQuerySchema, response: { 200: sermonListResponseSchema } } }, controller.publicList.bind(controller));
  fastify.get("/api/admin/sermons", { preHandler: canRead, schema: { tags: ["admin"], querystring: paginationQuerySchema, response: { 200: sermonListResponseSchema } } }, controller.list.bind(controller));
  fastify.get("/api/admin/sermons/:id", { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: sermonResponseSchema } } }, controller.get.bind(controller));
  fastify.post("/api/admin/sermons", { preHandler: canWrite, schema: { tags: ["admin"], body: sermonBodySchema, response: { 201: sermonResponseSchema } } }, controller.create.bind(controller));
  fastify.put("/api/admin/sermons/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, body: sermonUpdateBodySchema, response: { 200: sermonResponseSchema } } }, controller.update.bind(controller));
  fastify.delete("/api/admin/sermons/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } }, controller.delete.bind(controller));
};
