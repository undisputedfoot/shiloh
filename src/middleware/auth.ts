import type { FastifyReply, FastifyRequest, preHandlerHookHandler } from "fastify";
import type { UserRole } from "@prisma/client";
import { ApplicationError } from "../common/errors/application-error";
import { env } from "../config/env";
import { AuthRepository } from "../modules/auth/repository";
import { sha256, safeEqualHash } from "../utils/crypto";

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const requireAuth: preHandlerHookHandler = async (request, reply) => {
  const sessionToken = request.cookies[env.SESSION_COOKIE_NAME];

  if (!sessionToken) {
    throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
  }

  const repository = new AuthRepository(request.server.prisma);
  const session = await repository.findActiveSessionByTokenHash(sha256(sessionToken), new Date());

  if (!session) {
    reply.clearCookie(env.SESSION_COOKIE_NAME, { path: "/" });
    throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
  }

  request.authUser = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role
  };

  request.authSession = {
    id: session.id,
    csrfTokenHash: session.csrfTokenHash,
    expiresAt: session.expiresAt
  };
};

export function requireRoles(roles: readonly UserRole[]): preHandlerHookHandler {
  return async (request: FastifyRequest) => {
    if (!request.authUser) {
      throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
    }

    if (!roles.includes(request.authUser.role)) {
      throw new ApplicationError("You do not have permission to access this resource", "FORBIDDEN", 403);
    }
  };
}

export const requireCsrf: preHandlerHookHandler = async (request: FastifyRequest, _reply: FastifyReply) => {
  if (!unsafeMethods.has(request.method.toUpperCase())) {
    return;
  }

  if (!request.authSession) {
    throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
  }

  const csrfToken = request.headers["x-csrf-token"];

  if (typeof csrfToken !== "string" || csrfToken.length < 32) {
    throw new ApplicationError("CSRF token is missing or invalid", "CSRF_TOKEN_INVALID", 403);
  }

  if (!safeEqualHash(sha256(csrfToken), request.authSession.csrfTokenHash)) {
    throw new ApplicationError("CSRF token is missing or invalid", "CSRF_TOKEN_INVALID", 403);
  }
};
