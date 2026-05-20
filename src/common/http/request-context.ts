import type { FastifyRequest } from "fastify";
import { ApplicationError } from "../errors/application-error";
import type { AuditContext } from "../audit/audit.service";
import type { RequestContext } from "../../types";

export function auditContextFromRequest(request: FastifyRequest): AuditContext {
  if (!request.authUser) {
    throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
  }

  return {
    user: request.authUser,
    requestId: request.id,
    ipAddress: request.ip,
    userAgent: request.headers["user-agent"]
  };
}

export function requestContextFromRequest(request: FastifyRequest): RequestContext {
  return {
    requestId: request.id,
    ipAddress: request.ip,
    userAgent: request.headers["user-agent"]
  };
}
