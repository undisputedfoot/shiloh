import type { MediaKind } from "@prisma/client";

export interface MediaFileDto {
  id: string;
  kind: MediaKind;
  originalName: string | null;
  storageProvider: string;
  storageKey: string;
  publicUrl: string;
  thumbnailStorageKey: string | null;
  thumbnailUrl: string | null;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  altText: string | null;
  uploadedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaListQuery {
  page: number;
  pageSize: number;
  kind?: MediaKind | undefined;
  search?: string | undefined;
}

export interface UploadMediaInput {
  buffer: Buffer;
  filename: string;
  declaredMimeType: string;
  altText?: string | undefined;
}

export interface CreateMediaRecordInput {
  kind: MediaKind;
  originalName?: string | undefined;
  storageProvider: string;
  storageKey: string;
  publicUrl: string;
  thumbnailStorageKey?: string | undefined;
  thumbnailUrl?: string | undefined;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  width?: number | undefined;
  height?: number | undefined;
  durationSeconds?: number | undefined;
  altText?: string | undefined;
  uploadedById: string;
}
