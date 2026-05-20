import type { UserRole } from "@prisma/client";

export interface LoginInput {
  email: string;
  password: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface PasswordResetConfirmInput {
  token: string;
  newPassword: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface AuthRequestContext {
  requestId: string;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginResult {
  user: AuthUserDto;
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
}

export interface PasswordResetRequestResult {
  accepted: true;
  devResetToken?: string;
}
