import { NotificationType, type ContactMessage, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { NotificationService } from "../../common/notifications/notification.service";
import { assertHumanSubmission } from "../../common/security/spam-guard";
import { env } from "../../config/env";
import type { RequestContext } from "../../types";
import { toPrismaJson } from "../../utils/json";
import { ContactMessagesRepository } from "./repository";
import type {
  ContactMessageDto,
  ContactMessageListQuery,
  CreateContactMessageInput,
  PublicContactMessageDto,
  UpdateContactMessageInput
} from "./types";

function toDto(message: ContactMessage): ContactMessageDto {
  return {
    id: message.id,
    firstName: message.firstName,
    lastName: message.lastName,
    email: message.email,
    subject: message.subject,
    message: message.message,
    status: message.status,
    assignedToId: message.assignedToId,
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString(),
    archivedAt: message.archivedAt?.toISOString() ?? null
  };
}

function toPublicDto(message: ContactMessage): PublicContactMessageDto {
  return {
    id: message.id,
    status: message.status,
    createdAt: message.createdAt.toISOString(),
    message: "Contact message received"
  };
}

function auditJson(message: ContactMessage): Prisma.InputJsonValue {
  return toPrismaJson(toDto(message));
}

export class ContactMessagesService {
  public constructor(
    private readonly repository: ContactMessagesRepository,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService
  ) {}

  public async list(query: ContactMessageListQuery): Promise<{ data: ContactMessageDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<ContactMessageDto> {
    const message = await this.repository.findById(id);
    if (!message) throw new ApplicationError("Contact message not found", "NOT_FOUND", 404);
    return toDto(message);
  }

  public async create(input: CreateContactMessageInput, context: RequestContext): Promise<PublicContactMessageDto> {
    assertHumanSubmission({
      honeypot: input.website,
      textFields: [input.firstName, input.lastName ?? "", input.email, input.subject ?? "", input.message]
    });

    const created = await this.repository.create(input, context);
    await this.notifications.queue({
      type: NotificationType.CONTACT_MESSAGE,
      recipient: env.MAIL_ADMIN_TO ?? "admin@shilohholiness.org",
      subject: created.subject ?? "New contact message",
      bodyPreview: created.message,
      entityType: "contact_message",
      entityId: created.id
    });
    await this.notifications.queue({
      type: NotificationType.CONTACT_MESSAGE,
      recipient: created.email,
      subject: "We received your message",
      bodyPreview:
        "Thank you for contacting Shiloh Holiness Global Ministry. Your message has been received and our team will respond as appropriate.",
      entityType: "contact_message",
      entityId: created.id
    });

    return toPublicDto(created);
  }

  public async update(id: string, input: UpdateContactMessageInput, context: AuditContext): Promise<ContactMessageDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Contact message not found", "NOT_FOUND", 404);

    if (input.assignedToId) {
      const assignedUser = await this.repository.findAssignableUser(input.assignedToId);
      if (!assignedUser) throw new ApplicationError("Assigned contact user not found", "ASSIGNEE_NOT_FOUND", 400);
    }

    const updated = await this.repository.update(id, input);
    await this.audit.submissionUpdate(context, "contact_message", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Contact message not found", "NOT_FOUND", 404);
    const deleted = await this.repository.softDelete(id);
    await this.audit.submissionUpdate(context, "contact_message", id, auditJson(existing), auditJson(deleted));
  }
}
