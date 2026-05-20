import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";
import { ReadinessService } from "../src/modules/readiness/service";
import type { ReadinessRepository } from "../src/modules/readiness/repository";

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

describe("production readiness endpoint", () => {
  it("requires authentication for admin readiness checks", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/readiness"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });
});

describe("production readiness report", () => {
  it("builds a summary from automated checks and database metrics", async () => {
    const repository = {
      metrics: async () => ({
        activeUsers: 1,
        activeSuperAdmins: 1,
        pendingNotifications: 2,
        pendingDonations: 0
      })
    } as unknown as ReadinessRepository;

    const report = await new ReadinessService(repository).report();

    expect(report.summary.total).toBe(report.checks.length);
    expect(report.metrics.pendingNotifications).toBe(2);
    expect(report.checks.some((check) => check.id === "notifications.queue" && check.status === "WARN")).toBe(true);
    expect(report.manualChecks.length).toBeGreaterThan(0);
  });
});
