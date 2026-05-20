import { NotificationType, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { NotificationService } from "../../common/notifications/notification.service";
import { assertHumanSubmission } from "../../common/security/spam-guard";
import { env } from "../../config/env";
import type { RequestContext } from "../../types";
import { toPrismaJson } from "../../utils/json";
import { EventRegistrationsRepository, type EventRegistrationRecord } from "./repository";
import type {
  CreateEventRegistrationInput,
  EventRegistrationDto,
  EventRegistrationListQuery,
  PublicEventRegistrationDto,
  UpdateEventRegistrationInput
} from "./types";

function toDto(registration: EventRegistrationRecord): EventRegistrationDto {
  return {
    id: registration.id,
    eventId: registration.eventId,
    eventTitle: registration.event.title,
    eventStartsAt: registration.event.startsAt.toISOString(),
    name: registration.name,
    email: registration.email,
    phone: registration.phone,
    notes: registration.notes,
    status: registration.status,
    createdAt: registration.createdAt.toISOString(),
    updatedAt: registration.updatedAt.toISOString(),
    archivedAt: registration.archivedAt?.toISOString() ?? null
  };
}

function toPublicDto(registration: EventRegistrationRecord): PublicEventRegistrationDto {
  return {
    id: registration.id,
    eventId: registration.eventId,
    status: registration.status,
    createdAt: registration.createdAt.toISOString(),
    message: "Event registration received"
  };
}

function auditJson(registration: EventRegistrationRecord): Prisma.InputJsonValue {
  return toPrismaJson(toDto(registration));
}

export class EventRegistrationsService {
  public constructor(
    private readonly repository: EventRegistrationsRepository,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService
  ) {}

  public async list(query: EventRegistrationListQuery): Promise<{ data: EventRegistrationDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<EventRegistrationDto> {
    const registration = await this.repository.findById(id);
    if (!registration) throw new ApplicationError("Event registration not found", "NOT_FOUND", 404);
    return toDto(registration);
  }

  public async create(input: CreateEventRegistrationInput, context: RequestContext): Promise<PublicEventRegistrationDto> {
    assertHumanSubmission({
      honeypot: input.website,
      textFields: [input.name, input.email ?? "", input.phone ?? "", input.notes ?? ""]
    });

    const created = await this.repository.create(input, context);
    await this.notifications.queue({
      type: NotificationType.EVENT_REG,
      recipient: env.MAIL_ADMIN_TO ?? "admin@shilohholiness.org",
      subject: `New event registration: ${created.event.title}`,
      bodyPreview: `${created.name} registered for ${created.event.title}`,
      entityType: "event_registration",
      entityId: created.id
    });
    if (created.email) {
      await this.notifications.queue({
        type: NotificationType.EVENT_REG,
        recipient: created.email,
        subject: `Registration received: ${created.event.title}`,
        bodyPreview: `Thank you for registering for ${created.event.title}. We have received your registration.`,
        entityType: "event_registration",
        entityId: created.id
      });
    }

    return toPublicDto(created);
  }

  public async update(id: string, input: UpdateEventRegistrationInput, context: AuditContext): Promise<EventRegistrationDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Event registration not found", "NOT_FOUND", 404);
    const updated = await this.repository.update(id, input);
    await this.audit.submissionUpdate(context, "event_registration", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Event registration not found", "NOT_FOUND", 404);
    const deleted = await this.repository.softDelete(id);
    await this.audit.submissionUpdate(context, "event_registration", id, auditJson(existing), auditJson(deleted));
  }
}
