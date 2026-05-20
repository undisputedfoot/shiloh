import { AuditAction, UserRole, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { hashPassword } from "../../utils/password";
import { UsersRepository, type AdminUserRecord } from "./repository";
import type { AdminUserDto, CreateUserInput, ResetUserPasswordInput, UpdateUserInput, UserListQuery } from "./types";

function toDto(user: AdminUserRecord): AdminUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

function auditJson(user: AdminUserRecord): Prisma.InputJsonValue {
  return toPrismaJson(toDto(user));
}

export class UsersService {
  public constructor(private readonly repository: UsersRepository, private readonly audit: AuditService) {}

  public async list(query: UserListQuery): Promise<{ data: AdminUserDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return {
      data: result.items.map(toDto),
      meta: paginationMeta(query, result.total)
    };
  }

  public async get(id: string): Promise<AdminUserDto> {
    const user = await this.getRecord(id);
    return toDto(user);
  }

  public async create(input: CreateUserInput, context: AuditContext): Promise<AdminUserDto> {
    await this.assertEmailAvailable(input.email);

    const created = await this.repository.create(input, await hashPassword(input.password));
    await this.writeAudit(context, AuditAction.ROLE_CHANGE, created.id, undefined, auditJson(created));
    return toDto(created);
  }

  public async update(id: string, input: UpdateUserInput, context: AuditContext): Promise<AdminUserDto> {
    const existing = await this.getRecord(id);
    await this.assertEmailAvailable(input.email, id);
    await this.assertUserCanBeChanged(existing, input, context);

    const updated = await this.repository.update(id, input);

    if (input.isActive === false) {
      await this.repository.revokeUserSessions(id);
    }

    await this.writeAudit(context, AuditAction.ROLE_CHANGE, id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async resetPassword(id: string, input: ResetUserPasswordInput, context: AuditContext): Promise<AdminUserDto> {
    const existing = await this.getRecord(id);
    const updated = await this.repository.updatePassword(id, await hashPassword(input.newPassword));

    if (input.revokeSessions) {
      await this.repository.revokeUserSessions(id);
    }

    await this.writeAudit(context, AuditAction.PASSWORD_RESET, id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.getRecord(id);
    await this.assertUserCanBeChanged(existing, { isActive: false }, context, true);

    const deleted = await this.repository.softDelete(id);
    await this.repository.revokeUserSessions(id);
    await this.writeAudit(context, AuditAction.ROLE_CHANGE, id, auditJson(existing), auditJson(deleted));
  }

  private async getRecord(id: string): Promise<AdminUserRecord> {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new ApplicationError("User not found", "NOT_FOUND", 404);
    }
    return user;
  }

  private async assertEmailAvailable(email?: string | undefined, excludeUserId?: string | undefined): Promise<void> {
    if (!email) {
      return;
    }

    if (await this.repository.emailExists(email, excludeUserId)) {
      throw new ApplicationError("A user with this email already exists", "EMAIL_ALREADY_EXISTS", 409);
    }
  }

  private async assertUserCanBeChanged(
    existing: AdminUserRecord,
    input: UpdateUserInput,
    context: AuditContext,
    deleting = false
  ): Promise<void> {
    const isSelf = existing.id === context.user.id;

    if (isSelf && (deleting || input.isActive === false)) {
      throw new ApplicationError("You cannot deactivate or delete your own account", "SELF_LOCKOUT_BLOCKED", 400);
    }

    if (isSelf && input.role !== undefined && input.role !== existing.role) {
      throw new ApplicationError("You cannot change your own role", "SELF_ROLE_CHANGE_BLOCKED", 400);
    }

    const wouldRemoveSuperAdmin =
      existing.role === UserRole.SUPER_ADMIN &&
      (deleting || input.isActive === false || (input.role !== undefined && input.role !== UserRole.SUPER_ADMIN));

    if (wouldRemoveSuperAdmin && (await this.repository.countActiveSuperAdmins(existing.id)) === 0) {
      throw new ApplicationError("At least one active super admin must remain", "LAST_SUPER_ADMIN", 400);
    }
  }

  private async writeAudit(
    context: AuditContext,
    action: AuditAction,
    entityId: string,
    beforeJson: Prisma.InputJsonValue | undefined,
    afterJson: Prisma.InputJsonValue | undefined
  ): Promise<void> {
    await this.audit.writeRaw(context, action, "user", entityId, beforeJson, afterJson);
  }
}
