import type { AuditLog, Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { AuditLogsRepository } from "./repository";
import type { AuditLogDto, AuditLogExportQuery, AuditLogListQuery } from "./types";

function toDto(log: AuditLog): AuditLogDto {
  return {
    id: log.id,
    userId: log.userId,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    beforeJson: log.beforeJson,
    afterJson: log.afterJson,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    requestId: log.requestId,
    createdAt: log.createdAt.toISOString()
  };
}

function exportAuditJson(query: AuditLogExportQuery, count: number): Prisma.InputJsonValue {
  return toPrismaJson({ query, count });
}

export class AuditLogsService {
  public constructor(private readonly repository: AuditLogsRepository, private readonly audit: AuditService) {}

  public async list(query: AuditLogListQuery): Promise<{ data: AuditLogDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<AuditLogDto> {
    const log = await this.repository.findById(id);
    if (!log) throw new ApplicationError("Audit log not found", "NOT_FOUND", 404);
    return toDto(log);
  }

  public async export(query: AuditLogExportQuery, context: AuditContext): Promise<{ exportedAt: string; count: number; records: AuditLogDto[] }> {
    const records = await this.repository.export(query);
    await this.audit.export(context, "audit_log", exportAuditJson(query, records.length));
    return {
      exportedAt: new Date().toISOString(),
      count: records.length,
      records: records.map(toDto)
    };
  }
}
