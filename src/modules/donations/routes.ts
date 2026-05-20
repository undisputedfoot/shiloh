import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { idParamSchema } from "../../common/http/schemas";
import { NotificationService } from "../../common/notifications/notification.service";
import { env } from "../../config/env";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { DonationsController } from "./controller";
import { DonationsRepository } from "./repository";
import {
  adminDonationUpdateBodySchema,
  callbackAcceptedResponseSchema,
  donationListQuerySchema,
  donationListResponseSchema,
  donationResponseSchema,
  expireStaleDonationsBodySchema,
  expireStaleDonationsResponseSchema,
  initiateDonationBodySchema,
  initiateDonationResponseSchema,
  mpesaStatusQueryBodySchema,
  mpesaStatusQueryResponseSchema,
  mpesaReadinessResponseSchema,
  mpesaCallbackBodySchema
} from "./schemas";
import { DonationsService } from "./service";

export const donationsRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new DonationsController(
    new DonationsService(
      new DonationsRepository(fastify.prisma),
      new AuditService(fastify.prisma),
      new NotificationService(fastify.prisma)
    )
  );
  const canReadFinance = [requireAuth, requireRoles([UserRole.SUPER_ADMIN, UserRole.FINANCE])];
  const canWriteFinance = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN, UserRole.FINANCE])];

  fastify.post(
    "/api/public/donations/initiate",
    {
      config: { rateLimit: { max: env.PUBLIC_POST_RATE_LIMIT_MAX, timeWindow: "1 minute" } },
      schema: { tags: ["public"], body: initiateDonationBodySchema, response: { 201: initiateDonationResponseSchema } }
    },
    controller.initiate.bind(controller)
  );
  fastify.post(
    "/api/public/donations/mpesa-callback",
    {
      schema: { tags: ["public"], body: mpesaCallbackBodySchema, response: { 200: callbackAcceptedResponseSchema } }
    },
    controller.mpesaCallback.bind(controller)
  );
  fastify.get(
    "/api/admin/donations",
    { preHandler: canReadFinance, schema: { tags: ["admin"], querystring: donationListQuerySchema, response: { 200: donationListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/donations/mpesa-readiness",
    { preHandler: canReadFinance, schema: { tags: ["admin"], response: { 200: mpesaReadinessResponseSchema } } },
    controller.mpesaReadiness.bind(controller)
  );
  fastify.post(
    "/api/admin/donations/expire-stale",
    {
      preHandler: canWriteFinance,
      schema: { tags: ["admin"], body: expireStaleDonationsBodySchema, response: { 200: expireStaleDonationsResponseSchema } }
    },
    controller.expireStalePending.bind(controller)
  );
  fastify.post(
    "/api/admin/donations/:id/mpesa-status",
    {
      preHandler: canWriteFinance,
      schema: { tags: ["admin"], params: idParamSchema, body: mpesaStatusQueryBodySchema, response: { 200: mpesaStatusQueryResponseSchema } }
    },
    controller.queryMpesaStatus.bind(controller)
  );
  fastify.get(
    "/api/admin/donations/:id",
    { preHandler: canReadFinance, schema: { tags: ["admin"], params: idParamSchema, response: { 200: donationResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.put(
    "/api/admin/donations/:id",
    {
      preHandler: canWriteFinance,
      schema: { tags: ["admin"], params: idParamSchema, body: adminDonationUpdateBodySchema, response: { 200: donationResponseSchema } }
    },
    controller.update.bind(controller)
  );
};
