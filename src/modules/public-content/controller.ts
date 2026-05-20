import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import type { PublicContentService } from "./service";

export class PublicContentController {
  public constructor(private readonly service: PublicContentService) {}

  public async site(_request: FastifyRequest, reply: FastifyReply): Promise<void> {
    await reply.send(ok(await this.service.getSite()));
  }
}
