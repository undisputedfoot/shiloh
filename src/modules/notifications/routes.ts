import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { idParamSchema } from "../../common/http/schemas";
import { NotificationService } from "../../common/notifications/notification.service";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { NotificationsController } from "./controller";
import {
  notificationListQuerySchema,
  notificationListResponseSchema,
  notificationResponseSchema,
  processNotificationsBodySchema,
  processNotificationsResponseSchema,
  testNotificationBodySchema,
  testNotificationResponseSchema
} from "./schemas";

export const notificationsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new NotificationsController(new NotificationService(fastify.prisma));
  const canRead = [requireAuth, requireRoles([UserRole.SUPER_ADMIN])];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN])];

  fastify.get(
    "/api/admin/notifications",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: notificationListQuerySchema, response: { 200: notificationListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/notifications/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: notificationResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.post(
    "/api/admin/notifications/:id/send",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: notificationResponseSchema } } },
    controller.sendOne.bind(controller)
  );
  fastify.post(
    "/api/admin/notifications/process",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], body: processNotificationsBodySchema, response: { 200: processNotificationsResponseSchema } }
    },
    controller.processPending.bind(controller)
  );
  fastify.post(
    "/api/admin/notifications/test",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], body: testNotificationBodySchema, response: { 200: testNotificationResponseSchema } }
    },
    controller.sendTest.bind(controller)
  );
};
