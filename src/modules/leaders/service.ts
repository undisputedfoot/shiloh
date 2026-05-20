import { MediaKind, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { toMediaFileDto } from "../media/mapper";
import { LeadersRepository, type LeaderRecord } from "./repository";
import type { CreateLeaderInput, LeaderDto, LeaderListQuery, UpdateLeaderInput } from "./types";

function toDto(item: LeaderRecord): LeaderDto {
  return {
    id: item.id,
    name: item.name,
    title: item.title,
    bio: item.bio,
    ministryArea: item.ministryArea,
    photoId: item.photoId,
    photo: item.photo ? toMediaFileDto(item.photo) : null,
    sortOrder: item.sortOrder,
    publicationStatus: item.publicationStatus,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
  };
}
function auditJson(item: LeaderRecord): Prisma.InputJsonValue { return toPrismaJson(toDto(item)); }

export class LeadersService {
  public constructor(private readonly repository: LeadersRepository, private readonly audit: AuditService) {}
  public async list(query: LeaderListQuery): Promise<{ data: LeaderDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }
  public async listPublished(): Promise<LeaderDto[]> { return (await this.repository.listPublished()).map(toDto); }
  public async get(id: string): Promise<LeaderDto> { const item = await this.repository.findById(id); if (!item) throw new ApplicationError("Leader not found", "NOT_FOUND", 404); return toDto(item); }
  public async create(input: CreateLeaderInput, context: AuditContext): Promise<LeaderDto> {
    if (input.photoId && !(await this.repository.mediaExists(input.photoId, MediaKind.IMAGE))) {
      throw new ApplicationError("Leader photo must be an uploaded image", "INVALID_LEADER_PHOTO", 400);
    }
    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "leader", created.id, auditJson(created));
    return toDto(created);
  }
  public async update(id: string, input: UpdateLeaderInput, context: AuditContext): Promise<LeaderDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Leader not found", "NOT_FOUND", 404);
    if (input.photoId && !(await this.repository.mediaExists(input.photoId, MediaKind.IMAGE))) {
      throw new ApplicationError("Leader photo must be an uploaded image", "INVALID_LEADER_PHOTO", 400);
    }
    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "leader", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }
  public async delete(id: string, context: AuditContext): Promise<void> { const existing = await this.repository.findById(id); if (!existing) throw new ApplicationError("Leader not found", "NOT_FOUND", 404); await this.repository.softDelete(id, context.user.id); await this.audit.contentDelete(context, "leader", id, auditJson(existing)); }
}
