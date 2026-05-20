import type { FastifyPluginAsync } from "fastify";
import { PublicContentController } from "./controller";
import { publicSiteResponseSchema } from "./schemas";
import { PublicContentService } from "./service";

export const publicContentRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new PublicContentController(PublicContentService.fromPrisma(fastify.prisma));

  fastify.get(
    "/api/public/site",
    {
      schema: {
        tags: ["public"],
        response: {
          200: publicSiteResponseSchema
        }
      }
    },
    controller.site.bind(controller)
  );
};
