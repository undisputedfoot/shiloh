import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema, paginationQuerySchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { EventsController } from "./controller";
import { EventsRepository } from "./repository";
import { eventBodySchema, eventListResponseSchema, eventResponseSchema, eventUpdateBodySchema } from "./schemas";
import { EventsService } from "./service";

export const eventsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new EventsController(new EventsService(new EventsRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  fastify.get("/api/public/events", { schema: { tags: ["public"], querystring: paginationQuerySchema, response: { 200: eventListResponseSchema } } }, controller.publicList.bind(controller));
  fastify.get("/api/admin/events", { preHandler: canRead, schema: { tags: ["admin"], querystring: paginationQuerySchema, response: { 200: eventListResponseSchema } } }, controller.list.bind(controller));
  fastify.get("/api/admin/events/:id", { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: eventResponseSchema } } }, controller.get.bind(controller));
  fastify.post("/api/admin/events", { preHandler: canWrite, schema: { tags: ["admin"], body: eventBodySchema, response: { 201: eventResponseSchema } } }, controller.create.bind(controller));
  fastify.put("/api/admin/events/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, body: eventUpdateBodySchema, response: { 200: eventResponseSchema } } }, controller.update.bind(controller));
  fastify.delete("/api/admin/events/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } }, controller.delete.bind(controller));
};
