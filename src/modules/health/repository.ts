import type { PrismaClient } from "@prisma/client";

export class HealthRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async checkDatabase(): Promise<void> {
    await this.prisma.$queryRaw`SELECT 1`;
  }
}
