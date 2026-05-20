import fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { UserRole } from "@prisma/client";
import { buildApp } from "../src/app";
import errorHandlerPlugin from "../src/plugins/error-handler";
import { requireRoles } from "../src/middleware/auth";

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

describe("auth endpoints", () => {
  it("rejects unauthenticated admin profile access", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/me"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required"
      }
    });
  });

  it("validates login request bodies", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "not-an-email",
        password: ""
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects logout without a valid authenticated session", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: {
        "x-csrf-token": "test-csrf-token-that-is-long-enough"
      }
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required"
      }
    });
  });

  it("validates password reset request bodies", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/auth/password-reset/request",
      payload: {
        email: "bad"
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });
});

describe("RBAC middleware", () => {
  it("returns forbidden when an authenticated role is not allowed", async () => {
    const instance = fastify({ logger: false });
    app = instance;

    await instance.register(errorHandlerPlugin);

    instance.addHook("preHandler", async (request) => {
      request.authUser = {
        id: "user-1",
        name: "Viewer",
        email: "viewer@example.com",
        role: UserRole.VIEWER
      };
      request.authSession = {
        id: "session-1",
        csrfTokenHash: "a".repeat(64),
        expiresAt: new Date(Date.now() + 60_000)
      };
    });

    instance.get(
      "/admin-only",
      {
        preHandler: [requireRoles([UserRole.SUPER_ADMIN])]
      },
      async () => ({ data: { ok: true } })
    );

    const response = await instance.inject({
      method: "GET",
      url: "/admin-only"
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: {
        code: "FORBIDDEN",
        message: "You do not have permission to access this resource"
      }
    });
  });
});
