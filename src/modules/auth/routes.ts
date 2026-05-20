import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { NotificationService } from "../../common/notifications/notification.service";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { AuthController } from "./controller";
import { AuthRepository } from "./repository";
import {
  acceptedResponseSchema,
  authUserResponseSchema,
  changePasswordBodySchema,
  loginBodySchema,
  messageResponseSchema,
  passwordResetConfirmBodySchema,
  passwordResetRequestBodySchema
} from "./schemas";
import { AuthService } from "./service";

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  const repository = new AuthRepository(fastify.prisma);
  const service = new AuthService(repository, new NotificationService(fastify.prisma));
  const controller = new AuthController(service);

  fastify.post(
    "/api/auth/login",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute"
        }
      },
      schema: {
        tags: ["auth"],
        body: loginBodySchema,
        response: {
          200: authUserResponseSchema
        }
      }
    },
    controller.login.bind(controller)
  );

  fastify.post(
    "/api/auth/logout",
    {
      preHandler: [requireAuth, requireCsrf],
      schema: {
        tags: ["auth"],
        response: {
          200: messageResponseSchema
        }
      }
    },
    controller.logout.bind(controller)
  );

  fastify.post(
    "/api/auth/password-reset/request",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute"
        }
      },
      schema: {
        tags: ["auth"],
        body: passwordResetRequestBodySchema,
        response: {
          202: acceptedResponseSchema
        }
      }
    },
    controller.requestPasswordReset.bind(controller)
  );

  fastify.post(
    "/api/auth/password-reset/confirm",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute"
        }
      },
      schema: {
        tags: ["auth"],
        body: passwordResetConfirmBodySchema,
        response: {
          200: messageResponseSchema
        }
      }
    },
    controller.confirmPasswordReset.bind(controller)
  );

  fastify.get(
    "/api/admin/me",
    {
      preHandler: [requireAuth],
      schema: {
        tags: ["admin"],
        response: {
          200: authUserResponseSchema
        }
      }
    },
    controller.me.bind(controller)
  );

  fastify.post(
    "/api/admin/password/change",
    {
      preHandler: [
        requireAuth,
        requireCsrf,
        requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR, UserRole.FINANCE, UserRole.PRAYER_TEAM, UserRole.VIEWER])
      ],
      schema: {
        tags: ["admin"],
        body: changePasswordBodySchema,
        response: {
          200: messageResponseSchema
        }
      }
    },
    controller.changePassword.bind(controller)
  );
};
