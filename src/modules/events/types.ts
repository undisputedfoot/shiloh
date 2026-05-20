import type { PublicationStatus } from "@prisma/client";

export interface EventDto {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string;
  description: string;
  badge: string | null;
  imageId: string | null;
  registrationEnabled: boolean;
  capacity: number | null;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventListQuery {
  page: number;
  pageSize: number;
  publicationStatus?: PublicationStatus | undefined;
  search?: string | undefined;
}

export interface CreateEventInput {
  title: string;
  startsAt: Date;
  endsAt?: Date | null | undefined;
  location: string;
  description: string;
  badge?: string | null | undefined;
  imageId?: string | null | undefined;
  registrationEnabled?: boolean | undefined;
  capacity?: number | null | undefined;
  publicationStatus?: PublicationStatus | undefined;
}

export interface UpdateEventInput {
  title?: string | undefined;
  startsAt?: Date | undefined;
  endsAt?: Date | null | undefined;
  location?: string | undefined;
  description?: string | undefined;
  badge?: string | null | undefined;
  imageId?: string | null | undefined;
  registrationEnabled?: boolean | undefined;
  capacity?: number | null | undefined;
  publicationStatus?: PublicationStatus | undefined;
}
