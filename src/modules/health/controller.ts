import type { FastifyReply } from "fastify";
import { ok } from "../../common/http/api-response";
import type { HealthService } from "./service";

export class HealthController {
  public constructor(private readonly service: HealthService) {}

  public async health(_request: unknown, reply: FastifyReply): Promise<void> {
    await reply.send(ok(this.service.getHealth()));
  }

  public async readiness(_request: unknown, reply: FastifyReply): Promise<void> {
    await reply.send(ok(await this.service.getReadiness()));
  }
}
