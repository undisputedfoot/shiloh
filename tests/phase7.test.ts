import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";
import { buildEmailData, LogEmailProvider } from "../src/common/notifications/email-provider";
import { testNotificationValidator } from "../src/modules/notifications/validators";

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

describe("email message generation", () => {
  it("strips newline injection from email headers", () => {
    const data = buildEmailData({
      to: "admin@example.com",
      from: "Shiloh <no-reply@example.com>",
      subject: "Hello\r\nBcc: attacker@example.com",
      text: "Message body"
    });

    expect(data).toContain("Subject: Hello Bcc: attacker@example.com");
    expect(data).not.toContain("\r\nBcc:");
  });
});

describe("notification delivery", () => {
  it("uses the log provider when SMTP is not configured", async () => {
    const sent = await new LogEmailProvider().send({
      to: "recipient@example.com",
      from: "Shiloh <no-reply@example.com>",
      subject: "Test notification",
      text: "Test body"
    });

    expect(sent.provider).toBe("log");
    expect(sent.response.reason).toContain("SMTP is not configured");
  });

  it("validates test notification recipients", () => {
    const parsed = testNotificationValidator.parse({
      recipient: "Admin@Example.COM",
      subject: "SMTP test",
      message: "Testing delivery"
    });

    expect(parsed.recipient).toBe("Admin@Example.COM");
    expect(() => testNotificationValidator.parse({ recipient: "not-an-email" })).toThrow();
  });
});

describe("phase 7 admin endpoints", () => {
  it("requires authentication for notification administration", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/notifications"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("requires authentication for test notification delivery", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/admin/notifications/test",
      payload: {
        recipient: "admin@example.com"
      }
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("requires authentication for audit-log administration", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/audit-logs"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });
});
