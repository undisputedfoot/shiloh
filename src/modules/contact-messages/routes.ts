import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { NotificationService } from "../../common/notifications/notification.service";
import { env } from "../../config/env";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { ContactMessagesController } from "./controller";
import { ContactMessagesRepository } from "./repository";
import {
  contactMessageCreateBodySchema,
  contactMessageListResponseSchema,
  contactMessageListQuerySchema,
  contactMessageResponseSchema,
  contactMessageUpdateBodySchema,
  publicContactMessageAcceptedSchema
} from "./schemas";
import { ContactMessagesService } from "./service";

export const contactMessagesRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new ContactMessagesController(
    new ContactMessagesService(
      new ContactMessagesRepository(fastify.prisma),
      new AuditService(fastify.prisma),
      new NotificationService(fastify.prisma)
    )
  );
  const canRead = [requireAuth, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])];

  fastify.post(
    "/api/public/contact-messages",
    {
      config: { rateLimit: { max: env.PUBLIC_POST_RATE_LIMIT_MAX, timeWindow: "1 minute" } },
      schema: { tags: ["public"], body: contactMessageCreateBodySchema, response: { 201: publicContactMessageAcceptedSchema } }
    },
    controller.create.bind(controller)
  );
  fastify.get(
    "/api/admin/contact-messages",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: contactMessageListQuerySchema, response: { 200: contactMessageListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/contact-messages/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: contactMessageResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.put(
    "/api/admin/contact-messages/:id",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], params: idParamSchema, body: contactMessageUpdateBodySchema, response: { 200: contactMessageResponseSchema } }
    },
    controller.update.bind(controller)
  );
  fastify.delete(
    "/api/admin/contact-messages/:id",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
