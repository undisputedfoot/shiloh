import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import type { EventsService } from "./service";
import { createEventValidator, eventListQueryValidator, updateEventValidator } from "./validators";

export class EventsController {
  public constructor(private readonly service: EventsService) {}
  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = eventListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }
  public async publicList(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = eventListQueryValidator.parse(request.query);
    const result = await this.service.publicList(query);
    await reply.send(ok(result.data, result.meta));
  }
  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }
  public async create(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = createEventValidator.parse(request.body);
    await reply.code(201).send(ok(await this.service.create(body, auditContextFromRequest(request))));
  }
  public async update(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = updateEventValidator.parse(request.body);
    await reply.send(ok(await this.service.update(params.id, body, auditContextFromRequest(request))));
  }
  public async delete(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await this.service.delete(params.id, auditContextFromRequest(request));
    await reply.send(ok({ deleted: true }));
  }
}
