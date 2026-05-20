import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { uuidParamValidator } from "../../common/validators/params";
import type { NotificationService } from "../../common/notifications/notification.service";
import { notificationListQueryValidator, processNotificationsValidator, testNotificationValidator } from "./validators";

export class NotificationsController {
  public constructor(private readonly service: NotificationService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = notificationListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async sendOne(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.sendOne(params.id)));
  }

  public async processPending(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = processNotificationsValidator.parse(request.body ?? {});
    await reply.send(ok(await this.service.processPending(body.limit)));
  }

  public async sendTest(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const body = testNotificationValidator.parse(request.body ?? {});
    await reply.send(ok(await this.service.sendTest(body)));
  }
}
