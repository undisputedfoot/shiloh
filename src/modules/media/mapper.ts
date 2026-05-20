import type { MediaFile } from "@prisma/client";
import type { MediaFileDto } from "./types";

export function toMediaFileDto(file: MediaFile): MediaFileDto {
  return {
    id: file.id,
    kind: file.kind,
    originalName: file.originalName,
    storageProvider: file.storageProvider,
    storageKey: file.storageKey,
    publicUrl: file.publicUrl,
    thumbnailStorageKey: file.thumbnailStorageKey,
    thumbnailUrl: file.thumbnailUrl,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    checksumSha256: file.checksumSha256,
    width: file.width,
    height: file.height,
    durationSeconds: file.durationSeconds,
    altText: file.altText,
    uploadedById: file.uploadedById,
    createdAt: file.createdAt.toISOString(),
    updatedAt: file.updatedAt.toISOString()
  };
}
