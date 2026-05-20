import { AuditAction, NotificationType, type Prisma } from "@prisma/client";
import { NotificationService } from "../../common/notifications/notification.service";
import { ApplicationError } from "../../common/errors/application-error";
import { env } from "../../config/env";
import { randomToken, sha256 } from "../../utils/crypto";
import { hashPassword, verifyPassword } from "../../utils/password";
import type { AuthenticatedSession, AuthenticatedUser } from "../../types";
import { AuthRepository, type AuthUserRecord } from "./repository";
import type {
  AuthRequestContext,
  AuthUserDto,
  ChangePasswordInput,
  LoginInput,
  LoginResult,
  PasswordResetConfirmInput,
  PasswordResetRequestInput,
  PasswordResetRequestResult
} from "./types";

const PASSWORD_RESET_TTL_MINUTES = 30;

function toUserDto(user: AuthUserRecord): AuthUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function assertActiveUser(user: AuthUserRecord | null): asserts user is AuthUserRecord {
  if (!user || !user.isActive || user.deletedAt) {
    throw new ApplicationError("Invalid email or password", "INVALID_CREDENTIALS", 401);
  }
}

export class AuthService {
  public constructor(private readonly repository: AuthRepository, private readonly notifications?: NotificationService | undefined) {}

  public async login(input: LoginInput, context: AuthRequestContext): Promise<LoginResult> {
    await this.audit({
      action: AuditAction.LOGIN_ATTEMPT,
      entityType: "user",
      afterJson: { email: input.email },
      context
    });

    const user = await this.repository.findUserByEmail(input.email);

    try {
      assertActiveUser(user);
      const passwordMatches = await verifyPassword(input.password, user.passwordHash);

      if (!passwordMatches) {
        throw new ApplicationError("Invalid email or password", "INVALID_CREDENTIALS", 401);
      }

      const sessionToken = randomToken(48);
      const csrfToken = randomToken(32);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.SESSION_TTL_MINUTES * 60_000);

      await this.repository.createSession({
        userId: user.id,
        tokenHash: sha256(sessionToken),
        csrfTokenHash: sha256(csrfToken),
        expiresAt,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent
      });

      await this.repository.updateLastLogin(user.id, now);
      await this.audit({
        userId: user.id,
        action: AuditAction.LOGIN_SUCCESS,
        entityType: "user",
        entityId: user.id,
        context
      });

      return {
        user: toUserDto(user),
        sessionToken,
        csrfToken,
        expiresAt
      };
    } catch (error) {
      await this.audit({
        ...(user ? { userId: user.id, entityId: user.id } : {}),
        action: AuditAction.LOGIN_FAILURE,
        entityType: "user",
        afterJson: { email: input.email },
        context
      });

      throw error;
    }
  }

  public async logout(user: AuthenticatedUser, session: AuthenticatedSession, context: AuthRequestContext): Promise<void> {
    await this.repository.revokeSession(session.id, new Date());
    await this.audit({
      userId: user.id,
      action: AuditAction.LOGOUT,
      entityType: "session",
      entityId: session.id,
      context
    });
  }

  public async requestPasswordReset(
    input: PasswordResetRequestInput,
    context: AuthRequestContext
  ): Promise<PasswordResetRequestResult> {
    const user = await this.repository.findUserByEmail(input.email);

    if (!user || !user.isActive || user.deletedAt) {
      return { accepted: true };
    }

    const resetToken = randomToken(48);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60_000);

    await this.repository.createPasswordResetToken(user.id, sha256(resetToken), expiresAt);
    await this.audit({
      userId: user.id,
      action: AuditAction.PASSWORD_RESET,
      entityType: "user",
      entityId: user.id,
      context
    });
    await this.notifications?.queue({
      type: NotificationType.PASSWORD_RESET,
      recipient: user.email,
      subject: "Reset your Shiloh admin password",
      bodyPreview: `Use this secure link to reset your Shiloh admin password: ${env.FRONTEND_URL.replace(/\/+$/, "")}/reset-password?token=${resetToken}`,
      entityType: "user",
      entityId: user.id
    });

    if (env.NODE_ENV === "production") {
      return { accepted: true };
    }

    return {
      accepted: true,
      devResetToken: resetToken
    };
  }

  public async confirmPasswordReset(input: PasswordResetConfirmInput, context: AuthRequestContext): Promise<void> {
    const reset = await this.repository.findActivePasswordResetToken(sha256(input.token), new Date());

    if (!reset) {
      throw new ApplicationError("Reset token is invalid or expired", "INVALID_RESET_TOKEN", 400);
    }

    const passwordHash = await hashPassword(input.newPassword);
    const now = new Date();

    await this.repository.updatePassword(reset.userId, passwordHash);
    await this.repository.markPasswordResetUsed(reset.id, now);
    await this.repository.revokeUserSessions(reset.userId, now);
    await this.audit({
      userId: reset.userId,
      action: AuditAction.PASSWORD_RESET,
      entityType: "user",
      entityId: reset.userId,
      context
    });
  }

  public async changePassword(
    user: AuthenticatedUser,
    session: AuthenticatedSession,
    input: ChangePasswordInput,
    context: AuthRequestContext
  ): Promise<void> {
    const record = await this.repository.findUserById(user.id);

    if (!record || !record.isActive || record.deletedAt) {
      throw new ApplicationError("Authenticated user no longer exists", "UNAUTHORIZED", 401);
    }

    const currentPasswordMatches = await verifyPassword(input.currentPassword, record.passwordHash);

    if (!currentPasswordMatches) {
      throw new ApplicationError("Current password is incorrect", "INVALID_CURRENT_PASSWORD", 400);
    }

    await this.repository.updatePassword(user.id, await hashPassword(input.newPassword));
    await this.repository.revokeOtherUserSessions(user.id, session.id, new Date());
    await this.audit({
      userId: user.id,
      action: AuditAction.PASSWORD_CHANGE,
      entityType: "user",
      entityId: user.id,
      context
    });
  }

  private async audit(input: {
    userId?: string | undefined;
    action: AuditAction;
    entityType: string;
    entityId?: string | undefined;
    beforeJson?: Prisma.InputJsonValue | undefined;
    afterJson?: Prisma.InputJsonValue | undefined;
    context: AuthRequestContext;
  }): Promise<void> {
    await this.repository.createAuditLog({
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeJson: input.beforeJson,
      afterJson: input.afterJson,
      ipAddress: input.context.ipAddress,
      userAgent: input.context.userAgent,
      requestId: input.context.requestId
    });
  }
}
