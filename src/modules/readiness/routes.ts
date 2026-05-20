import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { requireAuth, requireRoles } from "../../middleware/auth";
import { ReadinessController } from "./controller";
import { ReadinessRepository } from "./repository";
import { readinessResponseSchema } from "./schemas";
import { ReadinessService } from "./service";

export const readinessRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new ReadinessController(new ReadinessService(new ReadinessRepository(fastify.prisma)));

  fastify.get(
    "/api/admin/readiness",
    {
      preHandler: [requireAuth, requireRoles([UserRole.SUPER_ADMIN])],
      schema: {
        tags: ["admin"],
        response: {
          200: readinessResponseSchema
        }
      }
    },
    controller.report.bind(controller)
  );
};
