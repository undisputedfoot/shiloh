import type { Prisma, PrismaClient } from "@prisma/client";

export class PublicContentRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async siteSettings(): Promise<Array<{ key: string; value: Prisma.JsonValue }>> {
    return this.prisma.siteSetting.findMany({
      where: { deletedAt: null },
      select: { key: true, value: true },
      orderBy: { key: "asc" }
    });
  }
}
