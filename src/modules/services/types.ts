import type { PublicationStatus } from "@prisma/client";

export interface ServiceDto {
  id: string;
  day: string;
  name: string;
  time: string;
  description: string;
  sortOrder: number;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceListQuery {
  page: number;
  pageSize: number;
  publicationStatus?: PublicationStatus | undefined;
  search?: string | undefined;
}

export interface CreateServiceInput {
  day: string;
  name: string;
  time: string;
  description: string;
  sortOrder?: number | undefined;
  publicationStatus?: PublicationStatus | undefined;
}

export interface UpdateServiceInput {
  day?: string | undefined;
  name?: string | undefined;
  time?: string | undefined;
  description?: string | undefined;
  sortOrder?: number | undefined;
  publicationStatus?: PublicationStatus | undefined;
}
