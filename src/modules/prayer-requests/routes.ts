import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { NotificationService } from "../../common/notifications/notification.service";
import { env } from "../../config/env";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { PrayerRequestsController } from "./controller";
import { PrayerRequestsRepository } from "./repository";
import {
  prayerRequestCreateBodySchema,
  prayerRequestListResponseSchema,
  prayerRequestListQuerySchema,
  prayerRequestResponseSchema,
  prayerRequestUpdateBodySchema,
  publicPrayerRequestAcceptedSchema
} from "./schemas";
import { PrayerRequestsService } from "./service";

export const prayerRequestsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new PrayerRequestsController(
    new PrayerRequestsService(
      new PrayerRequestsRepository(fastify.prisma),
      new AuditService(fastify.prisma),
      new NotificationService(fastify.prisma)
    )
  );
  const canRead = [requireAuth, requireRoles([UserRole.SUPER_ADMIN, UserRole.PRAYER_TEAM])];
  const canWrite = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.PRAYER_TEAM])];

  fastify.post(
    "/api/public/prayer-requests",
    {
      config: { rateLimit: { max: env.PUBLIC_POST_RATE_LIMIT_MAX, timeWindow: "1 minute" } },
      schema: { tags: ["public"], body: prayerRequestCreateBodySchema, response: { 201: publicPrayerRequestAcceptedSchema } }
    },
    controller.create.bind(controller)
  );
  fastify.get(
    "/api/admin/prayer-requests",
    { preHandler: canRead, schema: { tags: ["admin"], querystring: prayerRequestListQuerySchema, response: { 200: prayerRequestListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/prayer-requests/:id",
    { preHandler: canRead, schema: { tags: ["admin"], params: idParamSchema, response: { 200: prayerRequestResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.put(
    "/api/admin/prayer-requests/:id",
    {
      preHandler: canWrite,
      schema: { tags: ["admin"], params: idParamSchema, body: prayerRequestUpdateBodySchema, response: { 200: prayerRequestResponseSchema } }
    },
    controller.update.bind(controller)
  );
  fastify.delete(
    "/api/admin/prayer-requests/:id",
    { preHandler: canWrite, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
