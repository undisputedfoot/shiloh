import {
  NotificationStatus,
  NotificationType,
  type NotificationLog,
  type Prisma,
  type PrismaClient
} from "@prisma/client";
import { ApplicationError } from "../errors/application-error";
import { paginationMeta, toSkipTake } from "../http/pagination";
import { env } from "../../config/env";
import { toPrismaJson } from "../../utils/json";
import { buildEmailProvider, type EmailProvider } from "./email-provider";

export interface NotificationLogInput {
  type: NotificationType;
  recipient: string;
  subject: string;
  bodyPreview?: string | undefined;
  entityType: string;
  entityId: string;
}

export interface NotificationLogDto {
  id: string;
  type: NotificationType;
  recipient: string;
  subject: string;
  bodyPreview: string | null;
  status: NotificationStatus;
  attemptCount: number;
  lastError: string | null;
  provider: string | null;
  entityType: string | null;
  entityId: string | null;
  sentAt: string | null;
  failedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListQuery {
  page: number;
  pageSize: number;
  status?: NotificationStatus | undefined;
  type?: NotificationType | undefined;
  search?: string | undefined;
}

export interface NotificationProcessResult {
  processed: number;
  sent: number;
  failed: number;
}

export interface TestNotificationInput {
  recipient: string;
  subject: string;
  message: string;
}

export interface TestNotificationResult {
  providerConfigured: boolean;
  notification: NotificationLogDto;
}

function toDto(log: NotificationLog): NotificationLogDto {
  return {
    id: log.id,
    type: log.type,
    recipient: log.recipient,
    subject: log.subject,
    bodyPreview: log.bodyPreview,
    status: log.status,
    attemptCount: log.attemptCount,
    lastError: log.lastError,
    provider: log.provider,
    entityType: log.entityType,
    entityId: log.entityId,
    sentAt: log.sentAt?.toISOString() ?? null,
    failedAt: log.failedAt?.toISOString() ?? null,
    createdAt: log.createdAt.toISOString(),
    updatedAt: log.updatedAt.toISOString()
  };
}

function whereFromQuery(query: NotificationListQuery): Prisma.NotificationLogWhereInput {
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.search
      ? {
          OR: [
            { recipient: { contains: query.search, mode: "insensitive" } },
            { subject: { contains: query.search, mode: "insensitive" } },
            { bodyPreview: { contains: query.search, mode: "insensitive" } },
            { entityType: { contains: query.search, mode: "insensitive" } },
            { entityId: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class NotificationService {
  public constructor(private readonly prisma: PrismaClient, private readonly provider: EmailProvider = buildEmailProvider()) {}

  public async queue(input: NotificationLogInput): Promise<void> {
    await this.prisma.notificationLog.create({
      data: {
        type: input.type,
        recipient: input.recipient,
        subject: input.subject,
        status: NotificationStatus.PENDING,
        entityType: input.entityType,
        entityId: input.entityId,
        ...(input.bodyPreview ? { bodyPreview: input.bodyPreview.slice(0, 500) } : {})
      }
    });
  }

  public async list(query: NotificationListQuery): Promise<{ data: NotificationLogDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.notificationLog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.notificationLog.count({ where })
    ]);

    return { data: items.map(toDto), meta: paginationMeta(query, total) };
  }

  public async get(id: string): Promise<NotificationLogDto> {
    const log = await this.prisma.notificationLog.findUnique({ where: { id } });
    if (!log) throw new ApplicationError("Notification not found", "NOT_FOUND", 404);
    return toDto(log);
  }

  public async sendOne(id: string): Promise<NotificationLogDto> {
    const log = await this.prisma.notificationLog.findUnique({ where: { id } });
    if (!log) throw new ApplicationError("Notification not found", "NOT_FOUND", 404);

    return toDto(await this.deliver(log));
  }

  public async processPending(limit = env.NOTIFICATION_BATCH_SIZE): Promise<NotificationProcessResult> {
    const pending = await this.prisma.notificationLog.findMany({
      where: { status: { in: [NotificationStatus.PENDING, NotificationStatus.FAILED] } },
      orderBy: { createdAt: "asc" },
      take: limit
    });

    let sent = 0;
    let failed = 0;

    for (const log of pending) {
      const delivered = await this.deliver(log);
      if (delivered.status === NotificationStatus.SENT) {
        sent += 1;
      } else {
        failed += 1;
      }
    }

    return { processed: pending.length, sent, failed };
  }

  public async sendTest(input: TestNotificationInput): Promise<TestNotificationResult> {
    const log = await this.prisma.notificationLog.create({
      data: {
        type: NotificationType.CONTACT_MESSAGE,
        recipient: input.recipient,
        subject: input.subject,
        bodyPreview: input.message.slice(0, 500),
        status: NotificationStatus.PENDING,
        entityType: "notification_test",
        entityId: "manual"
      }
    });

    return {
      providerConfigured: Boolean(env.SMTP_HOST),
      notification: toDto(await this.deliver(log))
    };
  }

  private async deliver(log: NotificationLog): Promise<NotificationLog> {
    try {
      const result = await this.provider.send({
        to: log.recipient,
        from: env.MAIL_FROM,
        subject: log.subject,
        text: log.bodyPreview ?? log.subject
      });

      return this.prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: NotificationStatus.SENT,
          attemptCount: { increment: 1 },
          lastError: null,
          provider: result.provider,
          providerResponse: toPrismaJson(result.response),
          sentAt: new Date(),
          failedAt: null
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Notification delivery failed";
      return this.prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: NotificationStatus.FAILED,
          attemptCount: { increment: 1 },
          lastError: message,
          provider: "smtp",
          providerResponse: toPrismaJson({ error: message }),
          failedAt: new Date()
        }
      });
    }
  }
}
