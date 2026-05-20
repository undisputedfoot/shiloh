import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest, requestContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import type { ContactMessagesService } from "./service";
import { contactMessageListQueryValidator, createContactMessageValidator, updateContactMessageValidator } from "./validators";

export class ContactMessagesController {
  public constructor(private readonly service: ContactMessagesService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = contactMessageListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async create(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = createContactMessageValidator.parse(request.body);
    await reply.code(201).send(ok(await this.service.create(body, requestContextFromRequest(request))));
  }

  public async update(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = updateContactMessageValidator.parse(request.body);
    await reply.send(ok(await this.service.update(params.id, body, auditContextFromRequest(request))));
  }

  public async delete(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await this.service.delete(params.id, auditContextFromRequest(request));
    await reply.send(ok({ deleted: true }));
  }
}
