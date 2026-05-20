import { MediaKind, type Prisma } from "@prisma/client";
import crypto from "node:crypto";
import path from "node:path";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { detectUpload, assertUploadSize, sanitizeOriginalName } from "./file-detection";
import { processImage } from "./image-processor";
import { toMediaFileDto } from "./mapper";
import { MediaRepository } from "./repository";
import { assertFileScanClean } from "./scanner";
import { buildStorageProvider, type StorageProvider } from "./storage";
import type { MediaFileDto, MediaListQuery, UploadMediaInput } from "./types";

function auditJson(file: Parameters<typeof toMediaFileDto>[0]): Prisma.InputJsonValue {
  return toPrismaJson(toMediaFileDto(file));
}

function createStorageKey(extension: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `media/${year}/${month}/${crypto.randomUUID()}${extension}`;
}

function thumbnailKeyFromStorageKey(storageKey: string): string {
  const parsed = path.posix.parse(storageKey);
  return `${parsed.dir}/${parsed.name}-thumb${parsed.ext}`;
}

export class MediaService {
  public constructor(
    private readonly repository: MediaRepository,
    private readonly audit: AuditService,
    private readonly storage: StorageProvider = buildStorageProvider()
  ) {}

  public async list(query: MediaListQuery): Promise<{ data: MediaFileDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toMediaFileDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<MediaFileDto> {
    const media = await this.repository.findById(id);
    if (!media) throw new ApplicationError("Media file not found", "NOT_FOUND", 404);
    return toMediaFileDto(media);
  }

  public async upload(input: UploadMediaInput, context: AuditContext): Promise<MediaFileDto> {
    const detected = detectUpload(input.buffer, input.filename);
    assertUploadSize(input.buffer, detected);
    await assertFileScanClean(input.buffer);

    const originalName = sanitizeOriginalName(input.filename);
    const checksumSha256 = crypto.createHash("sha256").update(input.buffer).digest("hex");
    let uploadBuffer = input.buffer;
    let uploadMimeType = detected.mimeType;
    let uploadExtension = detected.extension;
    let thumbnailStorageKey: string | undefined;
    let thumbnailUrl: string | undefined;
    let width: number | undefined;
    let height: number | undefined;

    if (detected.kind === MediaKind.IMAGE) {
      const processed = await processImage(input.buffer);
      uploadBuffer = processed.buffer;
      uploadMimeType = processed.mimeType;
      uploadExtension = processed.extension;
      width = processed.width;
      height = processed.height;

      const primaryKey = createStorageKey(uploadExtension);
      const thumbKey = thumbnailKeyFromStorageKey(primaryKey);
      const [stored, thumbnail] = await Promise.all([
        this.storage.store({ key: primaryKey, buffer: uploadBuffer, contentType: uploadMimeType }),
        this.storage.store({ key: thumbKey, buffer: processed.thumbnailBuffer, contentType: uploadMimeType })
      ]);

      thumbnailStorageKey = thumbnail.storageKey;
      thumbnailUrl = thumbnail.publicUrl;
      const created = await this.repository.create({
        kind: detected.kind,
        originalName,
        storageProvider: stored.storageProvider,
        storageKey: stored.storageKey,
        publicUrl: stored.publicUrl,
        thumbnailStorageKey,
        thumbnailUrl,
        mimeType: uploadMimeType,
        sizeBytes: uploadBuffer.length,
        checksumSha256,
        width,
        height,
        altText: input.altText,
        uploadedById: context.user.id
      });

      await this.audit.mediaUpload(context, "media_file", created.id, auditJson(created));
      return toMediaFileDto(created);
    }

    const stored = await this.storage.store({
      key: createStorageKey(uploadExtension),
      buffer: uploadBuffer,
      contentType: uploadMimeType
    });

    const created = await this.repository.create({
      kind: detected.kind,
      originalName,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      mimeType: uploadMimeType,
      sizeBytes: uploadBuffer.length,
      checksumSha256,
      altText: input.altText,
      uploadedById: context.user.id
    });

    await this.audit.mediaUpload(context, "media_file", created.id, auditJson(created));
    return toMediaFileDto(created);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Media file not found", "NOT_FOUND", 404);

    const referenced = await this.repository.hasReferences(existing.id, existing.kind);
    if (referenced) {
      throw new ApplicationError("Media file is still referenced by content", "MEDIA_IN_USE", 409);
    }

    const deleted = await this.repository.softDelete(id);
    await this.audit.contentDelete(context, "media_file", id, auditJson(deleted));
  }
}
