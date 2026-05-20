import { UserRole, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateUserInput, UpdateUserInput, UserListQuery } from "./types";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
} satisfies Prisma.UserSelect;

export type AdminUserRecord = Prisma.UserGetPayload<{ select: typeof userSelect }>;

function whereFromQuery(query: UserListQuery): Prisma.UserWhereInput {
  return {
    deletedAt: null,
    ...(query.role ? { role: query.role } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class UsersRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: UserListQuery): Promise<{ items: AdminUserRecord[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [{ role: "asc" }, { name: "asc" }],
        skip,
        take
      }),
      this.prisma.user.count({ where })
    ]);

    return { items, total };
  }

  public async findById(id: string): Promise<AdminUserRecord | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: userSelect
    });
  }

  public async emailExists(email: string, excludeUserId?: string | undefined): Promise<boolean> {
    const existing = await this.prisma.user.findFirst({
      where: {
        email,
        deletedAt: null,
        ...(excludeUserId ? { id: { not: excludeUserId } } : {})
      },
      select: { id: true }
    });

    return Boolean(existing);
  }

  public async create(input: CreateUserInput, passwordHash: string): Promise<AdminUserRecord> {
    return this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        isActive: input.isActive ?? true
      },
      select: userSelect
    });
  }

  public async update(id: string, input: UpdateUserInput): Promise<AdminUserRecord> {
    const data: Prisma.UserUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email;
    if (input.role !== undefined) data.role = input.role;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    return this.prisma.user.update({
      where: { id },
      data,
      select: userSelect
    });
  }

  public async updatePassword(id: string, passwordHash: string): Promise<AdminUserRecord> {
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: userSelect
    });
  }

  public async softDelete(id: string): Promise<AdminUserRecord> {
    return this.prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date()
      },
      select: userSelect
    });
  }

  public async revokeUserSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null
      },
      data: { revokedAt: new Date() }
    });
  }

  public async countActiveSuperAdmins(excludeUserId?: string | undefined): Promise<number> {
    return this.prisma.user.count({
      where: {
        role: UserRole.SUPER_ADMIN,
        isActive: true,
        deletedAt: null,
        ...(excludeUserId ? { id: { not: excludeUserId } } : {})
      }
    });
  }
}
