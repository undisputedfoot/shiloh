import type { Prisma, Service } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { ServicesRepository } from "./repository";
import type { CreateServiceInput, ServiceDto, ServiceListQuery, UpdateServiceInput } from "./types";

function toDto(service: Service): ServiceDto {
  return {
    id: service.id,
    day: service.day,
    name: service.name,
    time: service.time,
    description: service.description,
    sortOrder: service.sortOrder,
    publicationStatus: service.publicationStatus,
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString()
  };
}

function auditJson(service: Service): Prisma.InputJsonValue {
  return toPrismaJson(toDto(service));
}

export class ServicesService {
  public constructor(
    private readonly repository: ServicesRepository,
    private readonly audit: AuditService
  ) {}

  public async list(query: ServiceListQuery): Promise<{ data: ServiceDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return {
      data: result.items.map(toDto),
      meta: paginationMeta(query, result.total)
    };
  }

  public async listPublished(): Promise<ServiceDto[]> {
    return (await this.repository.listPublished()).map(toDto);
  }

  public async get(id: string): Promise<ServiceDto> {
    const service = await this.repository.findById(id);
    if (!service) {
      throw new ApplicationError("Service not found", "NOT_FOUND", 404);
    }
    return toDto(service);
  }

  public async create(input: CreateServiceInput, context: AuditContext): Promise<ServiceDto> {
    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "service", created.id, auditJson(created));
    return toDto(created);
  }

  public async update(id: string, input: UpdateServiceInput, context: AuditContext): Promise<ServiceDto> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new ApplicationError("Service not found", "NOT_FOUND", 404);
    }
    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "service", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new ApplicationError("Service not found", "NOT_FOUND", 404);
    }
    await this.repository.softDelete(id, context.user.id);
    await this.audit.contentDelete(context, "service", id, auditJson(existing));
  }
}
