import type { UserRole } from "@prisma/client";
import type { PaginationQuery } from "../../common/http/pagination";

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserListQuery extends PaginationQuery {
  role?: UserRole | undefined;
  isActive?: boolean | undefined;
  search?: string | undefined;
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive?: boolean | undefined;
}

export interface UpdateUserInput {
  name?: string | undefined;
  email?: string | undefined;
  role?: UserRole | undefined;
  isActive?: boolean | undefined;
}

export interface ResetUserPasswordInput {
  newPassword: string;
  revokeSessions: boolean;
}
