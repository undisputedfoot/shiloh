import type { AuditAction } from "@prisma/client";

export interface AuditLogDto {
  id: string;
  userId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  beforeJson: unknown;
  afterJson: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface AuditLogListQuery {
  page: number;
  pageSize: number;
  action?: AuditAction | undefined;
  entityType?: string | undefined;
  entityId?: string | undefined;
  userId?: string | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
}

export interface AuditLogExportQuery extends Omit<AuditLogListQuery, "page" | "pageSize"> {
  limit: number;
}
