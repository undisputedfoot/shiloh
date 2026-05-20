import {
  AuditAction,
  type Prisma,
  type PrismaClient,
  type UserRole
} from "@prisma/client";

const authUserSelect = {
  id: true,
  name: true,
  email: true,
  passwordHash: true,
  role: true,
  isActive: true,
  deletedAt: true
} satisfies Prisma.UserSelect;

export type AuthUserRecord = Prisma.UserGetPayload<{ select: typeof authUserSelect }>;

export interface SessionWithUser {
  id: string;
  csrfTokenHash: string;
  expiresAt: Date;
  user: AuthUserRecord;
}

export interface PasswordResetWithUser {
  id: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
  user: AuthUserRecord;
}

export interface CreateSessionInput {
  userId: string;
  tokenHash: string;
  csrfTokenHash: string;
  expiresAt: Date;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export interface AuditInput {
  userId?: string | undefined;
  action: AuditAction;
  entityType: string;
  entityId?: string | undefined;
  beforeJson?: Prisma.InputJsonValue | undefined;
  afterJson?: Prisma.InputJsonValue | undefined;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export class AuthRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: authUserSelect
    });
  }

  public async findUserById(id: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: authUserSelect
    });
  }

  public async updateLastLogin(userId: string, lastLoginAt: Date): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt }
    });
  }

  public async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash }
    });
  }

  public async createSession(input: CreateSessionInput): Promise<void> {
    await this.prisma.session.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        csrfTokenHash: input.csrfTokenHash,
        expiresAt: input.expiresAt,
        ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
        ...(input.userAgent ? { userAgent: input.userAgent } : {})
      }
    });
  }

  public async findActiveSessionByTokenHash(tokenHash: string, now: Date): Promise<SessionWithUser | null> {
    return this.prisma.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: now },
        user: {
          isActive: true,
          deletedAt: null
        }
      },
      select: {
        id: true,
        csrfTokenHash: true,
        expiresAt: true,
        user: {
          select: authUserSelect
        }
      }
    });
  }

  public async revokeSession(sessionId: string, revokedAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        revokedAt: null
      },
      data: { revokedAt }
    });
  }

  public async revokeUserSessions(userId: string, revokedAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null
      },
      data: { revokedAt }
    });
  }

  public async revokeOtherUserSessions(userId: string, currentSessionId: string, revokedAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        userId,
        id: { not: currentSessionId },
        revokedAt: null
      },
      data: { revokedAt }
    });
  }

  public async createPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.prisma.passwordResetToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt
      }
    });
  }

  public async findActivePasswordResetToken(tokenHash: string, now: Date): Promise<PasswordResetWithUser | null> {
    return this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
        user: {
          isActive: true,
          deletedAt: null
        }
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
        user: {
          select: authUserSelect
        }
      }
    });
  }

  public async markPasswordResetUsed(tokenId: string, usedAt: Date): Promise<void> {
    await this.prisma.passwordResetToken.update({
      where: { id: tokenId },
      data: { usedAt }
    });
  }

  public async createAuditLog(input: AuditInput): Promise<void> {
    const data: Prisma.AuditLogUncheckedCreateInput = {
      action: input.action,
      entityType: input.entityType,
      ...(input.userId ? { userId: input.userId } : {}),
      ...(input.entityId ? { entityId: input.entityId } : {}),
      ...(input.beforeJson ? { beforeJson: input.beforeJson } : {}),
      ...(input.afterJson ? { afterJson: input.afterJson } : {}),
      ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
      ...(input.userAgent ? { userAgent: input.userAgent } : {}),
      ...(input.requestId ? { requestId: input.requestId } : {})
    };

    await this.prisma.auditLog.create({ data });
  }

  public async countUsersByRole(role: UserRole): Promise<number> {
    return this.prisma.user.count({
      where: {
        role,
        isActive: true,
        deletedAt: null
      }
    });
  }
}
