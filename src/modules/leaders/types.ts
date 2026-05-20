import type { PublicationStatus } from "@prisma/client";
import type { MediaFileDto } from "../media/types";

export interface LeaderDto {
  id: string;
  name: string;
  title: string;
  bio: string | null;
  ministryArea: string | null;
  photoId: string | null;
  photo: MediaFileDto | null;
  sortOrder: number;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderListQuery {
  page: number;
  pageSize: number;
  publicationStatus?: PublicationStatus | undefined;
  search?: string | undefined;
}

export interface CreateLeaderInput {
  name: string;
  title: string;
  bio?: string | null | undefined;
  ministryArea?: string | null | undefined;
  photoId?: string | null | undefined;
  sortOrder?: number | undefined;
  publicationStatus?: PublicationStatus | undefined;
}

export interface UpdateLeaderInput {
  name?: string | undefined;
  title?: string | undefined;
  bio?: string | null | undefined;
  ministryArea?: string | null | undefined;
  photoId?: string | null | undefined;
  sortOrder?: number | undefined;
  publicationStatus?: PublicationStatus | undefined;
}
