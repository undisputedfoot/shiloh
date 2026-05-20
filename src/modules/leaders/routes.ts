import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema, paginationQuerySchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { LeadersController } from "./controller";
import { LeadersRepository } from "./repository";
import { leaderBodySchema, leaderListResponseSchema, leaderResponseSchema, leaderUpdateBodySchema } from "./schemas";
import { LeadersService } from "./service";

export const leadersRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new LeadersController(new LeadersService(new LeadersRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  fastify.get("/api/admin/leaders", { preHandler: canRead, schema: { tags: ["admin"], querystring: paginationQuerySchema, response: { 200: leaderListResponseSchema } } }, controller.list.bind(controller));
  fastify.get("/api/admin/leaders/:id", { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: leaderResponseSchema } } }, controller.get.bind(controller));
  fastify.post("/api/admin/leaders", { preHandler: canWrite, schema: { tags: ["admin"], body: leaderBodySchema, response: { 201: leaderResponseSchema } } }, controller.create.bind(controller));
  fastify.put("/api/admin/leaders/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, body: leaderUpdateBodySchema, response: { 200: leaderResponseSchema } } }, controller.update.bind(controller));
  fastify.delete("/api/admin/leaders/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } }, controller.delete.bind(controller));
};
