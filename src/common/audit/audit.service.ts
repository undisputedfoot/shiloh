import { AuditAction, type Prisma, type PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types";

export interface AuditContext {
  user: AuthenticatedUser;
  requestId: string;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export class AuditService {
  public constructor(private readonly prisma: PrismaClient) {}

  public async contentCreate(
    context: AuditContext,
    entityType: string,
    entityId: string,
    afterJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.CONTENT_CREATE, entityType, entityId, undefined, afterJson);
  }

  public async contentUpdate(
    context: AuditContext,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue,
    afterJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.CONTENT_UPDATE, entityType, entityId, beforeJson, afterJson);
  }

  public async contentDelete(
    context: AuditContext,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.CONTENT_DELETE, entityType, entityId, beforeJson, undefined);
  }

  public async submissionUpdate(
    context: AuditContext,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue,
    afterJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.SUBMISSION_UPDATE, entityType, entityId, beforeJson, afterJson);
  }

  public async mediaUpload(
    context: AuditContext,
    entityType: string,
    entityId: string,
    afterJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.MEDIA_UPLOAD, entityType, entityId, undefined, afterJson);
  }

  public async donationUpdate(
    context: AuditContext,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue,
    afterJson: Prisma.InputJsonValue
  ): Promise<void> {
    await this.write(context, AuditAction.DONATION_UPDATE, entityType, entityId, beforeJson, afterJson);
  }

  public async export(context: AuditContext, entityType: string, afterJson: Prisma.InputJsonValue): Promise<void> {
    await this.write(context, AuditAction.EXPORT, entityType, "export", undefined, afterJson);
  }

  public async writeRaw(
    context: AuditContext,
    action: AuditAction,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue | undefined,
    afterJson: Prisma.InputJsonValue | undefined
  ): Promise<void> {
    await this.write(context, action, entityType, entityId, beforeJson, afterJson);
  }

  private async write(
    context: AuditContext,
    action: AuditAction,
    entityType: string,
    entityId: string,
    beforeJson: Prisma.InputJsonValue | undefined,
    afterJson: Prisma.InputJsonValue | undefined
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId: context.user.id,
        action,
        entityType,
        entityId,
        ...(beforeJson ? { beforeJson } : {}),
        ...(afterJson ? { afterJson } : {}),
        ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
        ...(context.userAgent ? { userAgent: context.userAgent } : {}),
        requestId: context.requestId
      }
    });
  }
}
