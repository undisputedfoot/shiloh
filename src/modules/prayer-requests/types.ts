import type { PrayerStatus } from "@prisma/client";

export interface PrayerRequestDto {
  id: string;
  firstName: string;
  email: string | null;
  category: string | null;
  requestText: string;
  isConfidential: boolean;
  wantsContact: boolean;
  status: PrayerStatus;
  assignedToId: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface PublicPrayerRequestDto {
  id: string;
  status: PrayerStatus;
  createdAt: string;
  message: string;
}

export interface PrayerRequestListQuery {
  page: number;
  pageSize: number;
  status?: PrayerStatus | undefined;
  assignedToId?: string | undefined;
  search?: string | undefined;
}

export interface CreatePrayerRequestInput {
  firstName: string;
  email?: string | undefined;
  category?: string | undefined;
  requestText: string;
  isConfidential?: boolean | undefined;
  wantsContact?: boolean | undefined;
  website?: string | undefined;
}

export interface UpdatePrayerRequestInput {
  status?: PrayerStatus | undefined;
  assignedToId?: string | null | undefined;
}
