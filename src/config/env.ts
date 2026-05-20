import "dotenv/config";
import { z } from "zod";

const booleanString = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  API_BASE_URL: z.string().url().default("http://localhost:4000"),
  CORS_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173,http://127.0.0.1:5500"),
  SWAGGER_ENABLED: booleanString.default(true),

  SESSION_COOKIE_NAME: z.string().min(1).default("shiloh_session"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(720),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW: z.string().default("1 minute"),
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
  PUBLIC_POST_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),

  UPLOAD_MAX_IMAGE_MB: z.coerce.number().int().positive().default(5),
  UPLOAD_MAX_AUDIO_MB: z.coerce.number().int().positive().default(100),
  UPLOAD_MAX_DOCUMENT_MB: z.coerce.number().int().positive().default(10),
  STORAGE_PROVIDER: z.enum(["local", "s3", "cloudinary"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("uploads"),
  STORAGE_PUBLIC_BASE_URL: z.string().url().default("http://localhost:4000/uploads"),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_REGION: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_SECURE: booleanString.default(false),
  SMTP_REQUIRE_TLS: booleanString.default(true),
  SMTP_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  NOTIFICATION_BATCH_SIZE: z.coerce.number().int().positive().max(100).default(20),
  MAIL_FROM: z.string().default("Shiloh Holiness <no-reply@shilohholiness.org>"),
  MAIL_ADMIN_TO: z.string().email().optional(),
  MAIL_PRAYER_TO: z.string().email().optional(),
  MAIL_FINANCE_TO: z.string().email().optional(),

  AUDIT_EXPORT_MAX_ROWS: z.coerce.number().int().positive().max(10_000).default(1000),

  BACKUP_DIR: z.string().default("backups"),
  BACKUP_RETENTION_DAYS: z.coerce.number().int().positive().max(365).default(14),
  PG_DUMP_PATH: z.string().optional(),

  MPESA_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  MPESA_CONSUMER_KEY: z.string().optional(),
  MPESA_CONSUMER_SECRET: z.string().optional(),
  MPESA_PASSKEY: z.string().optional(),
  MPESA_SHORTCODE: z.string().optional(),
  MPESA_CALLBACK_URL: z.string().url().optional(),
  MPESA_PENDING_TIMEOUT_MINUTES: z.coerce.number().int().positive().max(1440).default(30),

  ADMIN_SEED_NAME: z.string().default("Site Admin"),
  ADMIN_SEED_EMAIL: z.string().email().default("admin@shilohholiness.org"),
  ADMIN_SEED_PASSWORD: z.string().min(12).default("ChangeMeNow123!")
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const fields = Object.fromEntries(
    parsedEnv.error.issues.map((issue) => [issue.path.join("."), issue.message])
  );

  throw new Error(`Invalid environment configuration: ${JSON.stringify(fields)}`);
}

export const env = parsedEnv.data;
export type AppEnv = typeof env;

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);
