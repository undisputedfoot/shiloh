import { NotificationType, type PrayerRequest, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { NotificationService } from "../../common/notifications/notification.service";
import { assertHumanSubmission } from "../../common/security/spam-guard";
import { env } from "../../config/env";
import type { RequestContext } from "../../types";
import { toPrismaJson } from "../../utils/json";
import { PrayerRequestsRepository } from "./repository";
import type {
  CreatePrayerRequestInput,
  PrayerRequestDto,
  PrayerRequestListQuery,
  PublicPrayerRequestDto,
  UpdatePrayerRequestInput
} from "./types";

function toDto(request: PrayerRequest): PrayerRequestDto {
  return {
    id: request.id,
    firstName: request.firstName,
    email: request.email,
    category: request.category,
    requestText: request.requestText,
    isConfidential: request.isConfidential,
    wantsContact: request.wantsContact,
    status: request.status,
    assignedToId: request.assignedToId,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
    archivedAt: request.archivedAt?.toISOString() ?? null
  };
}

function toPublicDto(request: PrayerRequest): PublicPrayerRequestDto {
  return {
    id: request.id,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    message: "Prayer request received"
  };
}

function auditJson(request: PrayerRequest): Prisma.InputJsonValue {
  return toPrismaJson(toDto(request));
}

export class PrayerRequestsService {
  public constructor(
    private readonly repository: PrayerRequestsRepository,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService
  ) {}

  public async list(query: PrayerRequestListQuery): Promise<{ data: PrayerRequestDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<PrayerRequestDto> {
    const request = await this.repository.findById(id);
    if (!request) throw new ApplicationError("Prayer request not found", "NOT_FOUND", 404);
    return toDto(request);
  }

  public async create(input: CreatePrayerRequestInput, context: RequestContext): Promise<PublicPrayerRequestDto> {
    assertHumanSubmission({
      honeypot: input.website,
      textFields: [input.firstName, input.email ?? "", input.category ?? "", input.requestText]
    });

    const created = await this.repository.create(input, context);
    await this.notifications.queue({
      type: NotificationType.PRAYER_REQUEST,
      recipient: env.MAIL_PRAYER_TO ?? env.MAIL_ADMIN_TO ?? "prayer-team@shilohholiness.org",
      subject: "New prayer request",
      bodyPreview: created.isConfidential ? "Confidential prayer request received" : created.requestText,
      entityType: "prayer_request",
      entityId: created.id
    });
    if (created.email) {
      await this.notifications.queue({
        type: NotificationType.PRAYER_REQUEST,
        recipient: created.email,
        subject: "We received your prayer request",
        bodyPreview:
          "Thank you for sharing your prayer request with Shiloh Holiness Global Ministry. Our prayer team will stand with you in prayer.",
        entityType: "prayer_request",
        entityId: created.id
      });
    }

    return toPublicDto(created);
  }

  public async update(id: string, input: UpdatePrayerRequestInput, context: AuditContext): Promise<PrayerRequestDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Prayer request not found", "NOT_FOUND", 404);

    if (input.assignedToId) {
      const assignedUser = await this.repository.findAssignableUser(input.assignedToId);
      if (!assignedUser) throw new ApplicationError("Assigned prayer team user not found", "ASSIGNEE_NOT_FOUND", 400);
    }

    const updated = await this.repository.update(id, input);
    await this.audit.submissionUpdate(context, "prayer_request", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Prayer request not found", "NOT_FOUND", 404);
    const deleted = await this.repository.softDelete(id);
    await this.audit.submissionUpdate(context, "prayer_request", id, auditJson(existing), auditJson(deleted));
  }
}
