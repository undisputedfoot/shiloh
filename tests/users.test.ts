import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { UserRole } from "@prisma/client";
import { buildApp } from "../src/app";
import { UsersService } from "../src/modules/users/service";
import type { UsersRepository, AdminUserRecord } from "../src/modules/users/repository";
import type { AuditService, AuditContext } from "../src/common/audit/audit.service";
import { createUserValidator, resetUserPasswordValidator } from "../src/modules/users/validators";

let app: FastifyInstance | undefined;

async function testApp(): Promise<FastifyInstance> {
  app = await buildApp();
  return app;
}

afterEach(async () => {
  if (app) {
    await app.close();
    app = undefined;
  }
});

function userRecord(input: Partial<AdminUserRecord> = {}): AdminUserRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Site Admin",
    email: "admin@example.com",
    role: UserRole.SUPER_ADMIN,
    isActive: true,
    lastLoginAt: null,
    createdAt: new Date("2026-05-12T10:00:00.000Z"),
    updatedAt: new Date("2026-05-12T10:00:00.000Z"),
    deletedAt: null,
    ...input
  };
}

function auditContext(userId = "99999999-9999-4999-8999-999999999999"): AuditContext {
  return {
    user: {
      id: userId,
      name: "Actor",
      email: "actor@example.com",
      role: UserRole.SUPER_ADMIN
    },
    requestId: "test-request"
  };
}

describe("admin user endpoints", () => {
  it("requires authentication for user administration", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/users"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });
});

describe("admin user validation", () => {
  it("normalizes emails and requires strong account passwords", () => {
    const parsed = createUserValidator.parse({
      name: "Finance Admin",
      email: "Finance@Example.COM",
      password: "StrongPass123!",
      role: UserRole.FINANCE
    });

    expect(parsed.email).toBe("finance@example.com");
    expect(() =>
      createUserValidator.parse({
        name: "Weak User",
        email: "weak@example.com",
        password: "password",
        role: UserRole.VIEWER
      })
    ).toThrow();
  });

  it("revokes sessions by default when resetting a password", () => {
    const parsed = resetUserPasswordValidator.parse({
      newPassword: "AnotherStrong123!"
    });

    expect(parsed.revokeSessions).toBe(true);
  });
});

describe("admin user safeguards", () => {
  it("prevents a super admin from deleting their own account", async () => {
    const repository = {
      findById: async () => userRecord()
    } as unknown as UsersRepository;
    const audit = {} as unknown as AuditService;
    const service = new UsersService(repository, audit);

    await expect(service.delete("11111111-1111-4111-8111-111111111111", auditContext("11111111-1111-4111-8111-111111111111"))).rejects.toMatchObject({
      code: "SELF_LOCKOUT_BLOCKED"
    });
  });

  it("prevents downgrading the last active super admin", async () => {
    const repository = {
      findById: async () => userRecord(),
      countActiveSuperAdmins: async () => 0
    } as unknown as UsersRepository;
    const audit = {} as unknown as AuditService;
    const service = new UsersService(repository, audit);

    await expect(
      service.update("11111111-1111-4111-8111-111111111111", { role: UserRole.EDITOR }, auditContext())
    ).rejects.toMatchObject({
      code: "LAST_SUPER_ADMIN"
    });
  });
});
