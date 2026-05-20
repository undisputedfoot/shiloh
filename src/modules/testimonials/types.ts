import type { PublicationStatus } from "@prisma/client";

export interface TestimonialDto {
  id: string;
  authorName: string;
  memberSince: string | null;
  text: string;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialListQuery {
  page: number;
  pageSize: number;
  publicationStatus?: PublicationStatus | undefined;
  search?: string | undefined;
}

export interface CreateTestimonialInput {
  authorName: string;
  memberSince?: string | null | undefined;
  text: string;
  publicationStatus?: PublicationStatus | undefined;
}

export interface UpdateTestimonialInput {
  authorName?: string | undefined;
  memberSince?: string | null | undefined;
  text?: string | undefined;
  publicationStatus?: PublicationStatus | undefined;
}
