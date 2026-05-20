import type { PublicationStatus } from "@prisma/client";
import type { MediaFileDto } from "../media/types";

export interface SermonCategoryDto {
  id: string;
  name: string;
  slug: string;
}

export interface SermonDto {
  id: string;
  title: string;
  speaker: string;
  preachedAt: string | null;
  durationSeconds: number | null;
  category: SermonCategoryDto;
  description: string | null;
  videoUrl: string | null;
  audioMediaId: string | null;
  audioMedia: MediaFileDto | null;
  thumbnailId: string | null;
  thumbnail: MediaFileDto | null;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SermonListQuery {
  page: number;
  pageSize: number;
  publicationStatus?: PublicationStatus | undefined;
  search?: string | undefined;
  category?: string | undefined;
}

export interface CreateSermonInput {
  title: string;
  speaker: string;
  preachedAt?: Date | null | undefined;
  durationSeconds?: number | null | undefined;
  categoryId: string;
  description?: string | null | undefined;
  videoUrl?: string | null | undefined;
  audioMediaId?: string | null | undefined;
  thumbnailId?: string | null | undefined;
  publicationStatus?: PublicationStatus | undefined;
}

export interface UpdateSermonInput {
  title?: string | undefined;
  speaker?: string | undefined;
  preachedAt?: Date | null | undefined;
  durationSeconds?: number | null | undefined;
  categoryId?: string | undefined;
  description?: string | null | undefined;
  videoUrl?: string | null | undefined;
  audioMediaId?: string | null | undefined;
  thumbnailId?: string | null | undefined;
  publicationStatus?: PublicationStatus | undefined;
}
