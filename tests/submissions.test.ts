import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import fastify from "fastify";
import { UserRole } from "@prisma/client";
import { buildApp } from "../src/app";
import { assertHumanSubmission } from "../src/common/security/spam-guard";
import { requireRoles } from "../src/middleware/auth";
import errorHandlerPlugin from "../src/plugins/error-handler";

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

describe("public submission validation", () => {
  it("validates prayer request payloads before persistence", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/public/prayer-requests",
      payload: {
        firstName: "Jo",
        requestText: "too short"
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("requires contact details for event registrations", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/public/event-registrations",
      payload: {
        eventId: "00000000-0000-0000-0000-000000000000",
        name: "Jane Member"
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("requires authentication for admin submission workflows", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/prayer-requests"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("keeps sensitive submission inboxes limited to assigned roles", async () => {
    const instance = fastify({ logger: false });
    app = instance;

    await instance.register(errorHandlerPlugin);
    instance.get(
      "/prayer-team-probe",
      {
        preHandler: [
          async (request) => {
            request.authUser = {
              id: "prayer-user",
              name: "Prayer User",
              email: "prayer@example.com",
              role: UserRole.PRAYER_TEAM
            };
          },
          requireRoles([UserRole.SUPER_ADMIN, UserRole.PRAYER_TEAM])
        ]
      },
      async () => ({ data: { ok: true } })
    );
    instance.get(
      "/viewer-prayer-probe",
      {
        preHandler: [
          async (request) => {
            request.authUser = {
              id: "viewer-user",
              name: "Viewer User",
              email: "viewer@example.com",
              role: UserRole.VIEWER
            };
          },
          requireRoles([UserRole.SUPER_ADMIN, UserRole.PRAYER_TEAM])
        ]
      },
      async () => ({ data: { ok: true } })
    );
    instance.get(
      "/editor-contact-probe",
      {
        preHandler: [
          async (request) => {
            request.authUser = {
              id: "editor-user",
              name: "Editor User",
              email: "editor@example.com",
              role: UserRole.EDITOR
            };
          },
          requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])
        ]
      },
      async () => ({ data: { ok: true } })
    );
    instance.get(
      "/finance-contact-probe",
      {
        preHandler: [
          async (request) => {
            request.authUser = {
              id: "finance-user",
              name: "Finance User",
              email: "finance@example.com",
              role: UserRole.FINANCE
            };
          },
          requireRoles([UserRole.SUPER_ADMIN, UserRole.EDITOR])
        ]
      },
      async () => ({ data: { ok: true } })
    );

    const prayerTeam = await instance.inject({ method: "GET", url: "/prayer-team-probe" });
    const viewerPrayer = await instance.inject({ method: "GET", url: "/viewer-prayer-probe" });
    const editorContact = await instance.inject({ method: "GET", url: "/editor-contact-probe" });
    const financeContact = await instance.inject({ method: "GET", url: "/finance-contact-probe" });

    expect(prayerTeam.statusCode).toBe(200);
    expect(viewerPrayer.statusCode).toBe(403);
    expect(viewerPrayer.json().error.code).toBe("FORBIDDEN");
    expect(editorContact.statusCode).toBe(200);
    expect(financeContact.statusCode).toBe(403);
    expect(financeContact.json().error.code).toBe("FORBIDDEN");
  });
});

describe("spam guard", () => {
  it("rejects honeypot submissions", () => {
    expect(() =>
      assertHumanSubmission({
        honeypot: "bot-filled-field",
        textFields: ["Please pray with me"]
      })
    ).toThrowError("Submission was rejected");
  });

  it("rejects script-like content", () => {
    expect(() =>
      assertHumanSubmission({
        textFields: ["<script>alert('xss')</script>"]
      })
    ).toThrowError("Submission contains unsupported markup");
  });
});
