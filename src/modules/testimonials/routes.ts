import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema, paginationQuerySchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { TestimonialsController } from "./controller";
import { TestimonialsRepository } from "./repository";
import { testimonialBodySchema, testimonialListResponseSchema, testimonialResponseSchema, testimonialUpdateBodySchema } from "./schemas";
import { TestimonialsService } from "./service";

export const testimonialsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new TestimonialsController(new TestimonialsService(new TestimonialsRepository(fastify.prisma), new AuditService(fastify.prisma)));
  const canRead = [requireAuth];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  fastify.get("/api/admin/testimonials", { preHandler: canRead, schema: { tags: ["admin"], querystring: paginationQuerySchema, response: { 200: testimonialListResponseSchema } } }, controller.list.bind(controller));
  fastify.get("/api/admin/testimonials/:id", { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: testimonialResponseSchema } } }, controller.get.bind(controller));
  fastify.post("/api/admin/testimonials", { preHandler: canWrite, schema: { tags: ["admin"], body: testimonialBodySchema, response: { 201: testimonialResponseSchema } } }, controller.create.bind(controller));
  fastify.put("/api/admin/testimonials/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, body: testimonialUpdateBodySchema, response: { 200: testimonialResponseSchema } } }, controller.update.bind(controller));
  fastify.delete("/api/admin/testimonials/:id", { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } }, controller.delete.bind(controller));
};
