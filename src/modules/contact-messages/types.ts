import type { ContactStatus } from "@prisma/client";

export interface ContactMessageDto {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string;
  subject: string | null;
  message: string;
  status: ContactStatus;
  assignedToId: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface PublicContactMessageDto {
  id: string;
  status: ContactStatus;
  createdAt: string;
  message: string;
}

export interface ContactMessageListQuery {
  page: number;
  pageSize: number;
  status?: ContactStatus | undefined;
  assignedToId?: string | undefined;
  search?: string | undefined;
}

export interface CreateContactMessageInput {
  firstName: string;
  lastName?: string | undefined;
  email: string;
  subject?: string | undefined;
  message: string;
  website?: string | undefined;
}

export interface UpdateContactMessageInput {
  status?: ContactStatus | undefined;
  assignedToId?: string | null | undefined;
}
