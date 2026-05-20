import { MediaKind, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { toMediaFileDto } from "../media/mapper";
import { SermonsRepository, type SermonRecord } from "./repository";
import type { CreateSermonInput, SermonDto, SermonListQuery, UpdateSermonInput } from "./types";

function toDto(item: SermonRecord): SermonDto {
  return {
    id: item.id,
    title: item.title,
    speaker: item.speaker,
    preachedAt: item.preachedAt?.toISOString() ?? null,
    durationSeconds: item.durationSeconds,
    category: item.category,
    description: item.description,
    videoUrl: item.videoUrl,
    audioMediaId: item.audioMediaId,
    audioMedia: item.audioMedia ? toMediaFileDto(item.audioMedia) : null,
    thumbnailId: item.thumbnailId,
    thumbnail: item.thumbnail ? toMediaFileDto(item.thumbnail) : null,
    publicationStatus: item.publicationStatus,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
  };
}
function auditJson(item: SermonRecord): Prisma.InputJsonValue { return toPrismaJson(toDto(item)); }

export class SermonsService {
  public constructor(private readonly repository: SermonsRepository, private readonly audit: AuditService) {}
  public async list(query: SermonListQuery, publicOnly = false): Promise<{ data: SermonDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query, publicOnly);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }
  public async get(id: string): Promise<SermonDto> { const item = await this.repository.findById(id); if (!item) throw new ApplicationError("Sermon not found", "NOT_FOUND", 404); return toDto(item); }
  public async create(input: CreateSermonInput, context: AuditContext): Promise<SermonDto> {
    if (!(await this.repository.categoryExists(input.categoryId))) throw new ApplicationError("Sermon category not found", "SERMON_CATEGORY_NOT_FOUND", 400);
    await this.assertMediaReferences(input);
    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "sermon", created.id, auditJson(created));
    return toDto(created);
  }
  public async update(id: string, input: UpdateSermonInput, context: AuditContext): Promise<SermonDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Sermon not found", "NOT_FOUND", 404);
    if (input.categoryId && !(await this.repository.categoryExists(input.categoryId))) throw new ApplicationError("Sermon category not found", "SERMON_CATEGORY_NOT_FOUND", 400);
    await this.assertMediaReferences(input);
    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "sermon", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }
  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Sermon not found", "NOT_FOUND", 404);
    await this.repository.softDelete(id, context.user.id);
    await this.audit.contentDelete(context, "sermon", id, auditJson(existing));
  }
  private async assertMediaReferences(input: CreateSermonInput | UpdateSermonInput): Promise<void> {
    if (input.thumbnailId && !(await this.repository.mediaExists(input.thumbnailId, MediaKind.IMAGE))) {
      throw new ApplicationError("Sermon thumbnail must be an uploaded image", "INVALID_SERMON_THUMBNAIL", 400);
    }
    if (input.audioMediaId && !(await this.repository.mediaExists(input.audioMediaId, MediaKind.AUDIO))) {
      throw new ApplicationError("Sermon audio must be an uploaded audio file", "INVALID_SERMON_AUDIO", 400);
    }
  }
}
