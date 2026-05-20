import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { ZodError } from "zod";
import { ApplicationError, type ErrorFields } from "../common/errors/application-error";
import { errorResponse } from "../common/errors/error-response";

function isFastifyHttpError(error: unknown): error is Error & { statusCode: number; code?: string } {
  const maybeError = error as Error & { statusCode?: unknown };
  return typeof maybeError.statusCode === "number";
}

function zodFields(error: ZodError): ErrorFields {
  return Object.fromEntries(
    error.issues.map((issue) => [issue.path.join("."), issue.message])
  );
}

const errorHandlerPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.setNotFoundHandler((_request, reply) => {
    return reply.code(404).send(errorResponse("NOT_FOUND", "Route not found"));
  });

  fastify.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "request failed");

    if (error instanceof ApplicationError) {
      return reply
        .code(error.statusCode)
        .send(errorResponse(error.code, error.message, error.fields));
    }

    if (error instanceof ZodError) {
      return reply
        .code(400)
        .send(errorResponse("VALIDATION_ERROR", "Validation failed", zodFields(error)));
    }

    if (isFastifyHttpError(error)) {
      const statusCode = error.statusCode;
      const code = statusCode === 400 ? "VALIDATION_ERROR" : error.code ?? "HTTP_ERROR";
      return reply.code(statusCode).send(errorResponse(code, error.message));
    }

    return reply
      .code(500)
      .send(errorResponse("INTERNAL_SERVER_ERROR", "An unexpected error occurred"));
  });
};

export default fp(errorHandlerPlugin, {
  name: "error-handler-plugin"
});
