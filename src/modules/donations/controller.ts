import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest, requestContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import type { DonationsService } from "./service";
import {
  adminDonationUpdateValidator,
  donationListQueryValidator,
  expireStaleDonationsValidator,
  initiateDonationValidator
} from "./validators";

export class DonationsController {
  public constructor(private readonly service: DonationsService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = donationListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async mpesaReadiness(_request: FastifyRequest, reply: FastifyReply): Promise<void> {
    await reply.send(ok(this.service.mpesaReadiness()));
  }

  public async queryMpesaStatus(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.queryMpesaStatus(params.id, auditContextFromRequest(request))));
  }

  public async expireStalePending(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = expireStaleDonationsValidator.parse(request.body ?? {});
    await reply.send(ok(await this.service.expireStalePending(body)));
  }

  public async initiate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = initiateDonationValidator.parse(request.body);
    await reply.code(201).send(ok(await this.service.initiate(body, requestContextFromRequest(request))));
  }

  public async mpesaCallback(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    await reply.send(ok(await this.service.handleCallback(request.body)));
  }

  public async update(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    const body = adminDonationUpdateValidator.parse(request.body);
    await reply.send(ok(await this.service.adminUpdate(params.id, body, auditContextFromRequest(request))));
  }
}
