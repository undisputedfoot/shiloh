import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import type { AuditLogsService } from "./service";
import { auditLogExportQueryValidator, auditLogListQueryValidator } from "./validators";

export class AuditLogsController {
  public constructor(private readonly service: AuditLogsService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = auditLogListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async export(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = auditLogExportQueryValidator.parse(request.query);
    await reply.send(ok(await this.service.export(query, auditContextFromRequest(request))));
  }
}
