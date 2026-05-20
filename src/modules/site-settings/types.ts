import type { Prisma } from "@prisma/client";

export interface SiteSettingDto {
  id: string;
  key: string;
  value: Prisma.JsonValue;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSiteSettingInput {
  key: string;
  value: Prisma.InputJsonValue;
  description?: string | undefined;
}

export interface UpdateSiteSettingInput {
  value?: Prisma.InputJsonValue | undefined;
  description?: string | null | undefined;
}
