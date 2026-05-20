import type { EventRegistrationStatus } from "@prisma/client";

export interface EventRegistrationDto {
  id: string;
  eventId: string;
  eventTitle: string;
  eventStartsAt: string;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  status: EventRegistrationStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface PublicEventRegistrationDto {
  id: string;
  eventId: string;
  status: EventRegistrationStatus;
  createdAt: string;
  message: string;
}

export interface EventRegistrationListQuery {
  page: number;
  pageSize: number;
  status?: EventRegistrationStatus | undefined;
  eventId?: string | undefined;
  search?: string | undefined;
}

export interface CreateEventRegistrationInput {
  eventId: string;
  name: string;
  email?: string | undefined;
  phone?: string | undefined;
  notes?: string | undefined;
  website?: string | undefined;
}

export interface UpdateEventRegistrationInput {
  status: EventRegistrationStatus;
}
