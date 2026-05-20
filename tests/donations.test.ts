import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import fastify from "fastify";
import { UserRole } from "@prisma/client";
import { buildApp } from "../src/app";
import errorHandlerPlugin from "../src/plugins/error-handler";
import { requireRoles } from "../src/middleware/auth";
import { buildStkPassword, mpesaTimestamp } from "../src/modules/donations/mpesa-client";
import { parseMpesaCallback, parseMpesaTransactionDate } from "../src/modules/donations/mpesa-callback";
import { normalizeMpesaPhone } from "../src/modules/donations/phone";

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

describe("M-Pesa helpers", () => {
  it("normalizes Kenyan M-Pesa phone formats", () => {
    expect(normalizeMpesaPhone("0712 345 678")).toBe("254712345678");
    expect(normalizeMpesaPhone("+254712345678")).toBe("254712345678");
    expect(normalizeMpesaPhone("112345678")).toBe("254112345678");
  });

  it("builds the Daraja STK password from shortcode, passkey, and timestamp", () => {
    expect(buildStkPassword("174379", "passkey", "20260508203040")).toBe(
      Buffer.from("174379passkey20260508203040").toString("base64")
    );
  });

  it("formats Daraja timestamps in Africa/Nairobi time", () => {
    const date = new Date("2026-05-08T17:30:40.000Z");
    expect(mpesaTimestamp(date)).toBe("20260508203040");
  });
});

describe("M-Pesa callback parsing", () => {
  it("parses successful STK callbacks", () => {
    const parsed = parseMpesaCallback({
      Body: {
        stkCallback: {
          MerchantRequestID: "29115-34620561-1",
          CheckoutRequestID: "ws_CO_08052026203040999",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1500 },
              { Name: "MpesaReceiptNumber", Value: "T58ABC123" },
              { Name: "TransactionDate", Value: 20260508203040 },
              { Name: "PhoneNumber", Value: 254712345678 }
            ]
          }
        }
      }
    });

    expect(parsed.resultCode).toBe(0);
    expect(parsed.amount).toBe(1500);
    expect(parsed.receiptNumber).toBe("T58ABC123");
    expect(parsed.phone).toBe("254712345678");
    expect(parsed.transactionDate?.toISOString()).toBe("2026-05-08T17:30:40.000Z");
  });

  it("parses failed STK callbacks without metadata", () => {
    const parsed = parseMpesaCallback({
      Body: {
        stkCallback: {
          MerchantRequestID: "29115-34620561-1",
          CheckoutRequestID: "ws_CO_08052026203040999",
          ResultCode: 1032,
          ResultDesc: "Request cancelled by user"
        }
      }
    });

    expect(parsed.resultCode).toBe(1032);
    expect(parsed.receiptNumber).toBeUndefined();
  });

  it("parses M-Pesa transaction dates as Nairobi local time", () => {
    expect(parseMpesaTransactionDate(20260508203040)?.toISOString()).toBe("2026-05-08T17:30:40.000Z");
  });
});

describe("donation endpoints", () => {
  it("validates donation initiation request bodies", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/public/donations/initiate",
      payload: {
        amount: 0,
        phone: "bad"
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("requires finance authentication for admin donations", async () => {
    const instance = await testApp();

    const response = await instance.inject({
      method: "GET",
      url: "/api/admin/donations"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("requires finance authentication for M-Pesa reconciliation actions", async () => {
    const instance = await testApp();

    const statusQuery = await instance.inject({
      method: "POST",
      url: "/api/admin/donations/00000000-0000-0000-0000-000000000000/mpesa-status",
      payload: {}
    });
    const expireStale = await instance.inject({
      method: "POST",
      url: "/api/admin/donations/expire-stale",
      payload: {}
    });

    expect(statusQuery.statusCode).toBe(401);
    expect(statusQuery.json().error.code).toBe("UNAUTHORIZED");
    expect(expireStale.statusCode).toBe(401);
    expect(expireStale.json().error.code).toBe("UNAUTHORIZED");
  });

  it("allows only finance-capable roles through donation administration RBAC", async () => {
    const instance = fastify({ logger: false });
    app = instance;

    await instance.register(errorHandlerPlugin);
    instance.get(
      "/finance-probe",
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
          requireRoles([UserRole.SUPER_ADMIN, UserRole.FINANCE])
        ]
      },
      async () => ({ data: { ok: true } })
    );
    instance.get(
      "/editor-probe",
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
          requireRoles([UserRole.SUPER_ADMIN, UserRole.FINANCE])
        ]
      },
      async () => ({ data: { ok: true } })
    );

    const finance = await instance.inject({ method: "GET", url: "/finance-probe" });
    const editor = await instance.inject({ method: "GET", url: "/editor-probe" });

    expect(finance.statusCode).toBe(200);
    expect(editor.statusCode).toBe(403);
    expect(editor.json().error.code).toBe("FORBIDDEN");
  });
});
