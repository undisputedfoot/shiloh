import { type AuditLog, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { AuditLogExportQuery, AuditLogListQuery } from "./types";

function whereFromQuery(query: Omit<AuditLogListQuery, "page" | "pageSize">): Prisma.AuditLogWhereInput {
  return {
    ...(query.action ? { action: query.action } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.entityId ? { entityId: query.entityId } : {}),
    ...(query.userId ? { userId: query.userId } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {})
          }
        }
      : {})
  };
}

export class AuditLogsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: AuditLogListQuery): Promise<{ items: AuditLog[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.auditLog.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<AuditLog | null> {
    return this.prisma.auditLog.findUnique({ where: { id } });
  }

  public async export(query: AuditLogExportQuery): Promise<AuditLog[]> {
    const where = whereFromQuery(query);
    return this.prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: query.limit });
  }
}
