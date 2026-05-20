import type { Event, Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { EventsRepository } from "./repository";
import type { CreateEventInput, EventDto, EventListQuery, UpdateEventInput } from "./types";

function toDto(event: Event): EventDto {
  return {
    id: event.id,
    title: event.title,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt?.toISOString() ?? null,
    location: event.location,
    description: event.description,
    badge: event.badge,
    imageId: event.imageId,
    registrationEnabled: event.registrationEnabled,
    capacity: event.capacity,
    publicationStatus: event.publicationStatus,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString()
  };
}

function auditJson(event: Event): Prisma.InputJsonValue {
  return toPrismaJson(toDto(event));
}

export class EventsService {
  public constructor(private readonly repository: EventsRepository, private readonly audit: AuditService) {}

  public async list(query: EventListQuery): Promise<{ data: EventDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async publicList(query: EventListQuery): Promise<{ data: EventDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query, true);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async listPublished(limit?: number): Promise<EventDto[]> {
    return (await this.repository.listPublished(limit)).map(toDto);
  }

  public async get(id: string): Promise<EventDto> {
    const event = await this.repository.findById(id);
    if (!event) throw new ApplicationError("Event not found", "NOT_FOUND", 404);
    return toDto(event);
  }

  public async create(input: CreateEventInput, context: AuditContext): Promise<EventDto> {
    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "event", created.id, auditJson(created));
    return toDto(created);
  }

  public async update(id: string, input: UpdateEventInput, context: AuditContext): Promise<EventDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Event not found", "NOT_FOUND", 404);
    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "event", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Event not found", "NOT_FOUND", 404);
    await this.repository.softDelete(id, context.user.id);
    await this.audit.contentDelete(context, "event", id, auditJson(existing));
  }
}
