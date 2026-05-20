import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { env } from "../config/env";

const swaggerPlugin: FastifyPluginAsync = async (fastify) => {
  if (!env.SWAGGER_ENABLED) {
    return;
  }

  await fastify.register(swagger, {
    openapi: {
      info: {
        title: "Shiloh Holiness Global Ministry API",
        description: "Backend API for church content, submissions, donations, media, and admin workflows.",
        version: "0.1.0"
      },
      servers: [
        {
          url: env.API_BASE_URL,
          description: env.NODE_ENV
        }
      ],
      tags: [
        { name: "health", description: "Health and readiness checks" },
        { name: "public", description: "Public website endpoints" },
        { name: "auth", description: "Authentication endpoints" },
        { name: "admin", description: "Admin-only endpoints" }
      ]
    }
  });

  await fastify.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: true
    }
  });
};

export default fp(swaggerPlugin, {
  name: "swagger-plugin"
});
