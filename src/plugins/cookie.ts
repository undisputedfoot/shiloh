import cookie from "@fastify/cookie";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { env } from "../config/env";

const cookiePlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(cookie, {
    secret: env.SESSION_SECRET,
    hook: "onRequest",
    parseOptions: {
      sameSite: "strict",
      path: "/"
    }
  });
};

export default fp(cookiePlugin, {
  name: "cookie-plugin"
});
