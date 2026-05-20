import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { NotificationService } from "../../common/notifications/notification.service";
import { env } from "../../config/env";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { EventRegistrationsController } from "./controller";
import { EventRegistrationsRepository } from "./repository";
import {
  eventRegistrationCreateBodySchema,
  eventRegistrationListResponseSchema,
  eventRegistrationListQuerySchema,
  eventRegistrationResponseSchema,
  eventRegistrationUpdateBodySchema,
  publicEventRegistrationAcceptedSchema
} from "./schemas";
import { EventRegistrationsService } from "./service";

export const eventRegistrationsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new EventRegistrationsController(
    new EventRegistrationsService(
      new EventRegistrationsRepository(fastify.prisma),
      new AuditService(fastify.prisma),
      new NotificationService(fastify.prisma)
    )
  );
  const canRead = [requireAuth, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];

  fastify.post(
    "/api/public/event-registrations",
    {
      config: { rateLimit: { max: env.PUBLIC_POST_RATE_LIMIT_MAX, timeWindow: "1 minute" } },
      schema: { tags: ["public"], body: eventRegistrationCreateBodySchema, response: { 201: publicEventRegistrationAcceptedSchema } }
    },
    controller.create.bind(controller)
  );
  fastify.get(
    "/api/admin/event-registrations",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: eventRegistrationListQuerySchema, response: { 200: eventRegistrationListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/event-registrations/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: eventRegistrationResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.put(
    "/api/admin/event-registrations/:id",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], params: idParamSchema, body: eventRegistrationUpdateBodySchema, response: { 200: eventRegistrationResponseSchema } }
    },
    controller.update.bind(controller)
  );
  fastify.delete(
    "/api/admin/event-registrations/:id",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
