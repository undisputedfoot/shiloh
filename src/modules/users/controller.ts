import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import type { UsersService } from "./service";
import {
  createUserValidator,
  resetUserPasswordValidator,
  updateUserValidator,
  userListQueryValidator
} from "./validators";

export class UsersController {
  public constructor(private readonly service: UsersService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const result = await this.service.list(userListQueryValidator.parse(request.query));
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async create(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = createUserValidator.parse(request.body);
    await reply.code(201).send(ok(await this.service.create(body, auditContextFromRequest(request))));
  }

  public async update(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = updateUserValidator.parse(request.body);
    await reply.send(ok(await this.service.update(params.id, body, auditContextFromRequest(request))));
  }

  public async resetPassword(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = resetUserPasswordValidator.parse(request.body);
    await reply.send(ok(await this.service.resetPassword(params.id, body, auditContextFromRequest(request))));
  }

  public async delete(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await this.service.delete(params.id, auditContextFromRequest(request));
    await reply.send(ok({ deleted: true }));
  }
}
