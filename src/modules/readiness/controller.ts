import type { FastifyReply } from "fastify";
import { ok } from "../../common/http/api-response";
import type { ReadinessService } from "./service";

export class ReadinessController {
  public constructor(private readonly service: ReadinessService) {}

  public async report(_request: unknown, reply: FastifyReply): Promise<void> {
    await reply.send(ok(await this.service.report()));
  }
}
