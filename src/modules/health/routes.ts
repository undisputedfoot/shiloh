import type { FastifyPluginAsync } from "fastify";
import { HealthController } from "./controller";
import { HealthRepository } from "./repository";
import { healthResponseSchema, readinessResponseSchema } from "./schemas";
import { HealthService } from "./service";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  const repository = new HealthRepository(fastify.prisma);
  const service = new HealthService(repository);
  const controller = new HealthController(service);

  fastify.get(
    "/health",
    {
      schema: {
        tags: ["health"],
        response: {
          200: healthResponseSchema
        }
      }
    },
    controller.health.bind(controller)
  );

  fastify.get(
    "/health/ready",
    {
      schema: {
        tags: ["health"],
        response: {
          200: readinessResponseSchema
        }
      }
    },
    controller.readiness.bind(controller)
  );
};
