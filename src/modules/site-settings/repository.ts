import type { Prisma, PrismaClient, SiteSetting } from "@prisma/client";
import type { CreateSiteSettingInput, UpdateSiteSettingInput } from "./types";

export class SiteSettingsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(): Promise<SiteSetting[]> {
    return this.prisma.siteSetting.findMany({
      where: { deletedAt: null },
      orderBy: { key: "asc" }
    });
  }

  public async findById(id: string): Promise<SiteSetting | null> {
    return this.prisma.siteSetting.findFirst({
      where: { id, deletedAt: null }
    });
  }

  public async findByKey(key: string): Promise<SiteSetting | null> {
    return this.prisma.siteSetting.findFirst({
      where: { key, deletedAt: null }
    });
  }

  public async create(input: CreateSiteSettingInput, userId: string): Promise<SiteSetting> {
    return this.prisma.siteSetting.create({
      data: {
        key: input.key,
        value: input.value,
        ...(input.description !== undefined ? { description: input.description } : {}),
        createdById: userId,
        updatedById: userId
      }
    });
  }

  public async update(id: string, input: UpdateSiteSettingInput, userId: string): Promise<SiteSetting> {
    const data: Prisma.SiteSettingUpdateInput = {
      updatedById: userId
    };

    if (input.value !== undefined) {
      data.value = input.value;
    }

    if (input.description !== undefined) {
      data.description = input.description;
    }

    return this.prisma.siteSetting.update({
      where: { id },
      data
    });
  }

  public async softDelete(id: string, userId: string): Promise<SiteSetting> {
    return this.prisma.siteSetting.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedById: userId
      }
    });
  }
}
