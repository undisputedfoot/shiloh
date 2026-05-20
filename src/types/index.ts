import type { UserRole } from "@prisma/client";

export interface RequestContext {
  requestId: string;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedSession {
  id: string;
  csrfTokenHash: string;
  expiresAt: Date;
}
