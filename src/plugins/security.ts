import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { corsOrigins, env } from "../config/env";

function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, "");
}

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map((part) => Number.parseInt(part, 10));

  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  const first = parts[0];
  const second = parts[1];

  if (first === undefined || second === undefined) {
    return false;
  }

  return first === 10 || first === 127 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

function isDevelopmentOriginAllowed(origin: string): boolean {
  if (env.NODE_ENV !== "development") {
    return false;
  }

  if (origin === "null") {
    return true;
  }

  try {
    const url = new URL(origin);
    const hostname = url.hostname.toLowerCase();

    return ["http:", "https:"].includes(url.protocol) && (hostname === "localhost" || hostname === "[::1]" || isPrivateIpv4(hostname));
  } catch {
    return false;
  }
}

function withLoopbackOriginVariants(origins: readonly string[]): Set<string> {
  const allowedOrigins = new Set(origins.map(normalizeOrigin));

  for (const origin of origins) {
    const url = new URL(origin);

    if (url.hostname === "localhost") {
      allowedOrigins.add(`${url.protocol}//127.0.0.1${url.port ? `:${url.port}` : ""}`);
    }

    if (url.hostname === "127.0.0.1") {
      allowedOrigins.add(`${url.protocol}//localhost${url.port ? `:${url.port}` : ""}`);
    }
  }

  return allowedOrigins;
}

const allowedOrigins = withLoopbackOriginVariants([...corsOrigins, env.FRONTEND_URL, env.API_BASE_URL]);

const securityPlugin: FastifyPluginAsync = async (fastify) => {
  const helmetOptions =
    env.NODE_ENV === "production"
      ? { global: true }
      : { global: true, contentSecurityPolicy: false };

  await fastify.register(helmet, {
    ...helmetOptions
  });

  await fastify.register(cors, {
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(normalizeOrigin(origin)) || isDevelopmentOriginAllowed(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    }
  });

  await fastify.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
    hook: "onRequest"
  });
};

export default fp(securityPlugin, {
  name: "security-plugin"
});
