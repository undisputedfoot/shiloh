import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";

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

describe("health endpoints", () => {
  it("returns service metadata from the root endpoint", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      data: {
        name: "Shiloh Holiness Global Ministry API",
        version: "0.1.0",
        environment: "test"
      }
    });
  });

  it("returns liveness health without requiring a database query", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/health"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      data: {
        status: "ok",
        service: "shiloh-api"
      }
    });
  });

  it("uses the consistent API error shape for unknown routes", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/missing"
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found"
      }
    });
  });
});
