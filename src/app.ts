import fastify, { type FastifyInstance } from "fastify";
import { ok } from "./common/http/api-response";
import { env } from "./config/env";
import { auditLogsRoutes } from "./modules/audit-logs/routes";
import { authRoutes } from "./modules/auth/routes";
import { contactMessagesRoutes } from "./modules/contact-messages/routes";
import { donationsRoutes } from "./modules/donations/routes";
import { eventRegistrationsRoutes } from "./modules/event-registrations/routes";
import { eventsRoutes } from "./modules/events/routes";
import errorHandlerPlugin from "./plugins/error-handler";
import cookiePlugin from "./plugins/cookie";
import frontendPagesPlugin from "./plugins/frontend-pages";
import { leadersRoutes } from "./modules/leaders/routes";
import { mediaRoutes } from "./modules/media/routes";
import multipartPlugin from "./plugins/multipart";
import { notificationsRoutes } from "./modules/notifications/routes";
import prismaPlugin from "./plugins/prisma";
import { publicContentRoutes } from "./modules/public-content/routes";
import { prayerRequestsRoutes } from "./modules/prayer-requests/routes";
import { readinessRoutes } from "./modules/readiness/routes";
import { sermonsRoutes } from "./modules/sermons/routes";
import { servicesRoutes } from "./modules/services/routes";
import securityPlugin from "./plugins/security";
import { siteSettingsRoutes } from "./modules/site-settings/routes";
import staticFilesPlugin from "./plugins/static-files";
import swaggerPlugin from "./plugins/swagger";
import { testimonialsRoutes } from "./modules/testimonials/routes";
import { healthRoutes } from "./modules/health/routes";
import { usersRoutes } from "./modules/users/routes";
import { buildLoggerOptions } from "./utils/logger";

export async function buildApp(): Promise<FastifyInstance> {
  const app = fastify({
    logger: buildLoggerOptions(),
    requestIdHeader: "x-request-id",
    trustProxy: env.NODE_ENV === "production"
  });

  await app.register(errorHandlerPlugin);
  await app.register(cookiePlugin);
  await app.register(securityPlugin);
  await app.register(swaggerPlugin);
  await app.register(multipartPlugin);
  await app.register(staticFilesPlugin);
  await app.register(frontendPagesPlugin);
  await app.register(prismaPlugin);

  app.get(
    "/",
    {
      schema: {
        tags: ["health"],
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  version: { type: "string" },
                  environment: { type: "string" }
                },
                required: ["name", "version", "environment"]
              }
            },
            required: ["data"]
          }
        }
      }
    },
    async () =>
      ok({
        name: "Shiloh Holiness Global Ministry API",
        version: "0.1.0",
        environment: env.NODE_ENV
      })
  );

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(prayerRequestsRoutes);
  await app.register(contactMessagesRoutes);
  await app.register(eventRegistrationsRoutes);
  await app.register(donationsRoutes);
  await app.register(siteSettingsRoutes);
  await app.register(servicesRoutes);
  await app.register(eventsRoutes);
  await app.register(sermonsRoutes);
  await app.register(testimonialsRoutes);
  await app.register(leadersRoutes);
  await app.register(mediaRoutes);
  await app.register(notificationsRoutes);
  await app.register(auditLogsRoutes);
  await app.register(usersRoutes);
  await app.register(readinessRoutes);
  await app.register(publicContentRoutes);

  return app;
}
