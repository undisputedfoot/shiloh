import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import { toPrismaJson } from "../../utils/json";
import type { SiteSettingsService } from "./service";
import { createSiteSettingValidator, updateSiteSettingValidator } from "./validators";

export class SiteSettingsController {
  public constructor(private readonly service: SiteSettingsService) {}

  public async list(_request: FastifyRequest, reply: FastifyReply): Promise<void> {
    await reply.send(ok(await this.service.list()));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async create(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = createSiteSettingValidator.parse(request.body);
    const setting = await this.service.create(
      {
        key: body.key,
        value: toPrismaJson(body.value),
        description: body.description
      },
      auditContextFromRequest(request)
    );
    await reply.code(201).send(ok(setting));
  }

  public async update(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = updateSiteSettingValidator.parse(request.body);
    const setting = await this.service.update(
      params.id,
      {
        value: body.value === undefined ? undefined : toPrismaJson(body.value),
        description: body.description
      },
      auditContextFromRequest(request)
    );
    await reply.send(ok(setting));
  }

  public async delete(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await this.service.delete(params.id, auditContextFromRequest(request));
    await reply.send(ok({ deleted: true }));
  }
}
