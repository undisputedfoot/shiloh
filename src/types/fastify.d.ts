import type { PrismaClient } from "@prisma/client";
import type { AuthenticatedSession, AuthenticatedUser } from "./index";

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
  }

  interface FastifyRequest {
    authUser: AuthenticatedUser | undefined;
    authSession: AuthenticatedSession | undefined;
  }
}
