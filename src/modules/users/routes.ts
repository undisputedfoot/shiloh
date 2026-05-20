import { UserRole } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import { AuditService } from "../../common/audit/audit.service";
import { deletedResponseSchema, idParamSchema } from "../../common/http/schemas";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth";
import { UsersController } from "./controller";
import { UsersRepository } from "./repository";
import {
  userBodySchema,
  userListQuerySchema,
  userListResponseSchema,
  userPasswordResetBodySchema,
  userResponseSchema,
  userUpdateBodySchema
} from "./schemas";
import { UsersService } from "./service";

export const usersRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new UsersController(
    new UsersService(new UsersRepository(fastify.prisma), new AuditService(fastify.prisma))
  );
  const canManageUsers = [requireAuth, requireRoles([UserRole.SUPER_ADMIN])];
  const canWriteUsers = [requireAuth, requireCsrf, requireRoles([UserRole.SUPER_ADMIN])];

  fastify.get(
    "/api/admin/users",
    { preHandler: canManageUsers, schema: { tags: ["admin"], querystring: userListQuerySchema, response: { 200: userListResponseSchema } } },
    controller.list.bind(controller)
  );
  fastify.get(
    "/api/admin/users/:id",
    { preHandler: canManageUsers, schema: { tags: ["admin"], params: idParamSchema, response: { 200: userResponseSchema } } },
    controller.get.bind(controller)
  );
  fastify.post(
    "/api/admin/users",
    { preHandler: canWriteUsers, schema: { tags: ["admin"], body: userBodySchema, response: { 201: userResponseSchema } } },
    controller.create.bind(controller)
  );
  fastify.put(
    "/api/admin/users/:id",
    { preHandler: canWriteUsers, schema: { tags: ["admin"], params: idParamSchema, body: userUpdateBodySchema, response: { 200: userResponseSchema } } },
    controller.update.bind(controller)
  );
  fastify.post(
    "/api/admin/users/:id/password",
    { preHandler: canWriteUsers, schema: { tags: ["admin"], params: idParamSchema, body: userPasswordResetBodySchema, response: { 200: userResponseSchema } } },
    controller.resetPassword.bind(controller)
  );
  fastify.delete(
    "/api/admin/users/:id",
    { preHandler: canWriteUsers, schema: { tags: ["admin"], params: idParamSchema, response: { 200: deletedResponseSchema } } },
    controller.delete.bind(controller)
  );
};
