import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { createPrismaClient } from "../database/prisma";

const prismaPlugin: FastifyPluginAsync = async (fastify) => {
  const prisma = createPrismaClient();

  fastify.decorate("prisma", prisma);

  fastify.addHook("onClose", async () => {
    await prisma.$disconnect();
  });
};

export default fp(prismaPlugin, {
  name: "prisma-plugin"
});
