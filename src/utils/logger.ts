import type { FastifyServerOptions } from "fastify";
import { env } from "../config/env";

type LoggerOption = NonNullable<FastifyServerOptions["logger"]>;

export function buildLoggerOptions(): LoggerOption {
  if (env.NODE_ENV === "test") {
    return false;
  }

  const baseLogger = {
    level: env.LOG_LEVEL,
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "password",
        "passwordHash",
        "sessionToken",
        "SESSION_SECRET",
        "SMTP_PASS",
        "MPESA_CONSUMER_SECRET",
        "MPESA_PASSKEY",
        "STORAGE_SECRET_KEY"
      ],
      censor: "[REDACTED]"
    }
  };

  if (env.NODE_ENV !== "development") {
    return baseLogger;
  }

  return {
    ...baseLogger,
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard"
      }
    }
  };
}
