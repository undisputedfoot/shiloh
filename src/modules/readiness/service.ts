import { corsOrigins, env } from "../../config/env";
import { ReadinessRepository } from "./repository";
import type { ProductionReadinessReport, ReadinessCheck, ReadinessCheckStatus, ReadinessMetrics } from "./types";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);
const PLACEHOLDER_VALUES = new Set([
  "",
  "changemenow123!",
  "replace-with-at-least-32-random-characters",
  "choose_a_strong_password_here"
]);

function normalizeSecret(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function isPlaceholderSecret(value: string | undefined): boolean {
  return PLACEHOLDER_VALUES.has(normalizeSecret(value));
}

function hostOf(value: string): string | null {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function isHttps(value: string | undefined): boolean {
  return Boolean(value?.startsWith("https://"));
}

function isLocalUrl(value: string | undefined): boolean {
  if (!value) return false;
  const host = hostOf(value);
  return Boolean(host && LOCAL_HOSTS.has(host));
}

function statusCheck(
  id: string,
  category: string,
  label: string,
  status: ReadinessCheckStatus,
  message: string,
  recommendation?: string
): ReadinessCheck {
  return {
    id,
    category,
    label,
    status,
    message,
    ...(recommendation ? { recommendation } : {})
  };
}

function requiredEnvCheck(key: string, label: string, category: string): ReadinessCheck {
  const value = process.env[key];
  return value && value.trim().length > 0
    ? statusCheck(`env.${key}`, category, label, "PASS", `${key} is configured.`)
    : statusCheck(`env.${key}`, category, label, "FAIL", `${key} is missing.`, `Set ${key} in the production environment.`);
}

function databaseHostCheck(): ReadinessCheck {
  const host = hostOf(env.DATABASE_URL);

  if (!host) {
    return statusCheck("database.url", "Database", "Database URL", "FAIL", "DATABASE_URL is not a valid URL.", "Use the managed PostgreSQL connection string.");
  }

  if (env.NODE_ENV === "production" && LOCAL_HOSTS.has(host)) {
    return statusCheck(
      "database.host",
      "Database",
      "Database Host",
      "FAIL",
      "Production DATABASE_URL points to a local host.",
      "Use the hosted PostgreSQL database connection string before launch."
    );
  }

  return statusCheck("database.host", "Database", "Database Host", "PASS", "DATABASE_URL points to a non-placeholder PostgreSQL host.");
}

function sessionSecretCheck(): ReadinessCheck {
  if (env.SESSION_SECRET.length < 32) {
    return statusCheck("security.session_secret_length", "Security", "Session Secret Length", "FAIL", "SESSION_SECRET is too short.", "Use at least 32 random characters.");
  }

  if (isPlaceholderSecret(env.SESSION_SECRET)) {
    return statusCheck("security.session_secret_placeholder", "Security", "Session Secret Value", "FAIL", "SESSION_SECRET is still a placeholder.", "Generate a unique random production secret.");
  }

  return statusCheck("security.session_secret", "Security", "Session Secret", "PASS", "SESSION_SECRET is configured with a non-placeholder value.");
}

function corsCheck(): ReadinessCheck {
  const localOrigins = corsOrigins.filter((origin) => isLocalUrl(origin));
  const wildcardOrigins = corsOrigins.filter((origin) => origin === "*");

  if (wildcardOrigins.length > 0) {
    return statusCheck("security.cors_wildcard", "Security", "CORS Origins", "FAIL", "CORS_ORIGINS contains a wildcard.", "Restrict CORS_ORIGINS to the real frontend domains only.");
  }

  if (env.NODE_ENV === "production" && localOrigins.length > 0) {
    return statusCheck("security.cors_local", "Security", "CORS Origins", "FAIL", "Production CORS_ORIGINS includes local development origins.", "Remove localhost and 127.0.0.1 origins before launch.");
  }

  return statusCheck("security.cors", "Security", "CORS Origins", "PASS", "CORS origins are explicit.");
}

function publicUrlCheck(id: string, label: string, value: string): ReadinessCheck {
  if (env.NODE_ENV === "production" && !isHttps(value)) {
    return statusCheck(id, "Public URLs", label, "FAIL", `${label} is not HTTPS.`, "Use HTTPS URLs for production.");
  }

  if (env.NODE_ENV === "production" && isLocalUrl(value)) {
    return statusCheck(id, "Public URLs", label, "FAIL", `${label} points to a local development host.`, "Use the deployed public domain.");
  }

  return statusCheck(id, "Public URLs", label, "PASS", `${label} is configured.`);
}

function swaggerCheck(): ReadinessCheck {
  if (env.NODE_ENV === "production" && env.SWAGGER_ENABLED) {
    return statusCheck("security.swagger", "Security", "Swagger UI", "WARN", "Swagger is enabled in production.", "Disable SWAGGER_ENABLED unless the docs are protected behind private access.");
  }

  return statusCheck("security.swagger", "Security", "Swagger UI", "PASS", "Swagger exposure is acceptable for this environment.");
}

function storageCheck(): ReadinessCheck {
  if (env.NODE_ENV === "production" && env.STORAGE_PROVIDER === "local") {
    return statusCheck("storage.provider", "Storage", "Upload Storage", "FAIL", "Production storage is still local disk.", "Use durable object storage such as S3 or Cloudinary before launch.");
  }

  if (env.STORAGE_PROVIDER === "s3") {
    const missing = ["STORAGE_BUCKET", "STORAGE_REGION", "STORAGE_ACCESS_KEY", "STORAGE_SECRET_KEY"].filter((key) => !(process.env[key]?.trim()));
    if (missing.length > 0) {
      return statusCheck("storage.s3", "Storage", "S3 Configuration", "FAIL", `Missing S3 settings: ${missing.join(", ")}.`, "Set all required S3 storage environment variables.");
    }
  }

  if (env.STORAGE_PROVIDER === "cloudinary") {
    const missing = ["STORAGE_BUCKET", "STORAGE_ACCESS_KEY", "STORAGE_SECRET_KEY"].filter((key) => !(process.env[key]?.trim()));
    if (missing.length > 0) {
      return statusCheck("storage.cloudinary", "Storage", "Cloudinary Configuration", "FAIL", `Missing Cloudinary settings: ${missing.join(", ")}.`, "Set the Cloudinary account, key, and secret variables.");
    }
  }

  return statusCheck("storage.provider", "Storage", "Upload Storage", "PASS", "Upload storage configuration is ready for this environment.");
}

function smtpCheck(): ReadinessCheck {
  const missing = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM", "MAIL_ADMIN_TO", "MAIL_PRAYER_TO", "MAIL_FINANCE_TO"].filter((key) => !(process.env[key]?.trim()));

  if (env.NODE_ENV === "production" && missing.length > 0) {
    return statusCheck("notifications.smtp", "Notifications", "SMTP Configuration", "FAIL", `Missing notification settings: ${missing.join(", ")}.`, "Configure SMTP and ministry recipient mailboxes before launch.");
  }

  if (missing.length > 0) {
    return statusCheck("notifications.smtp", "Notifications", "SMTP Configuration", "WARN", "SMTP is not fully configured, so local log delivery will be used.", "Configure SMTP before production launch.");
  }

  return statusCheck("notifications.smtp", "Notifications", "SMTP Configuration", "PASS", "SMTP and notification recipients are configured.");
}

function mpesaCheck(): ReadinessCheck {
  const missing = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_PASSKEY", "MPESA_SHORTCODE", "MPESA_CALLBACK_URL"].filter((key) => !(process.env[key]?.trim()));

  if (missing.length > 0) {
    return statusCheck("payments.mpesa_credentials", "Payments", "M-Pesa Credentials", env.NODE_ENV === "production" ? "FAIL" : "WARN", `Missing M-Pesa settings: ${missing.join(", ")}.`, "Set Daraja credentials and callback URL.");
  }

  if (env.NODE_ENV === "production" && env.MPESA_ENV !== "production") {
    return statusCheck("payments.mpesa_environment", "Payments", "M-Pesa Environment", "FAIL", "M-Pesa is still in sandbox mode.", "Use production Daraja credentials and MPESA_ENV=production.");
  }

  if (env.NODE_ENV === "production" && !isHttps(env.MPESA_CALLBACK_URL)) {
    return statusCheck("payments.mpesa_callback_https", "Payments", "M-Pesa Callback URL", "FAIL", "M-Pesa callback URL is not HTTPS.", "Use a public HTTPS callback URL.");
  }

  return statusCheck("payments.mpesa", "Payments", "M-Pesa Daraja", "PASS", "M-Pesa settings are configured for this environment.");
}

function seedPasswordCheck(): ReadinessCheck {
  if (env.NODE_ENV === "production" && isPlaceholderSecret(env.ADMIN_SEED_PASSWORD)) {
    return statusCheck("security.seed_password", "Security", "Seed Admin Password", "FAIL", "ADMIN_SEED_PASSWORD is still a known placeholder.", "Use a temporary strong secret, seed once, then rotate the admin password.");
  }

  return statusCheck("security.seed_password", "Security", "Seed Admin Password", "PASS", "Seed admin password is not a known placeholder.");
}

function backupConfigCheck(): ReadinessCheck {
  return statusCheck(
    "backups.configuration",
    "Backups",
    "Backup Configuration",
    "PASS",
    `Backups will be written to ${env.BACKUP_DIR} and retained for ${env.BACKUP_RETENTION_DAYS} day(s).`
  );
}

function metricsChecks(metrics: ReadinessMetrics): ReadinessCheck[] {
  return [
    metrics.activeSuperAdmins > 0
      ? statusCheck("users.super_admin", "Users", "Active Super Admin", "PASS", `${metrics.activeSuperAdmins} active super admin account(s) exist.`)
      : statusCheck("users.super_admin", "Users", "Active Super Admin", "FAIL", "No active super admin account exists.", "Seed or create at least one super admin before launch."),
    metrics.activeUsers >= 2
      ? statusCheck("users.role_distribution", "Users", "Separate Admin Accounts", "PASS", `${metrics.activeUsers} active admin account(s) exist.`)
      : statusCheck("users.role_distribution", "Users", "Separate Admin Accounts", "WARN", "Only one active admin account exists.", "Create separate finance, editor, and prayer-team accounts before launch."),
    metrics.pendingNotifications === 0
      ? statusCheck("notifications.queue", "Notifications", "Pending Notifications", "PASS", "No pending notifications are waiting.")
      : statusCheck("notifications.queue", "Notifications", "Pending Notifications", "WARN", `${metrics.pendingNotifications} notification(s) are pending.`, "Run npm run notifications:process and configure a scheduler."),
    metrics.pendingDonations === 0
      ? statusCheck("payments.pending_donations", "Payments", "Pending Donations", "PASS", "No pending donations are waiting.")
      : statusCheck("payments.pending_donations", "Payments", "Pending Donations", "WARN", `${metrics.pendingDonations} donation(s) are pending.`, "Run npm run donations:expire-stale or reconcile pending M-Pesa transactions.")
  ];
}

function manualChecks(): ReadinessCheck[] {
  return [
    statusCheck("manual.https", "Manual", "HTTPS Certificate", "WARN", "Confirm the production API and website use valid HTTPS certificates.", "Test the public domains in a browser before launch."),
    statusCheck("manual.backups", "Manual", "Database Backups", "WARN", "Confirm PostgreSQL automated backups and restore testing are enabled.", "Schedule npm run db:backup daily and test one restore."),
    statusCheck("manual.jobs", "Manual", "Background Jobs", "WARN", "Confirm notification processing and stale donation cleanup are scheduled.", "Schedule npm run jobs:maintenance every one to five minutes."),
    statusCheck("manual.daraja_callback", "Manual", "Daraja Callback Registration", "WARN", "Confirm the production callback URL is saved in Safaricom Daraja.", "Use the exact /api/public/donations/mpesa-callback URL."),
    statusCheck("manual.admin_rotation", "Manual", "Admin Password Rotation", "WARN", "Confirm seeded or temporary passwords were changed after first login.", "Use Users & Roles to reset any temporary passwords.")
  ];
}

export class ReadinessService {
  public constructor(private readonly repository: ReadinessRepository) {}

  public async report(): Promise<ProductionReadinessReport> {
    const metrics = await this.repository.metrics();
    const checks = [
      publicUrlCheck("urls.frontend", "Frontend URL", env.FRONTEND_URL),
      publicUrlCheck("urls.api", "API Base URL", env.API_BASE_URL),
      databaseHostCheck(),
      sessionSecretCheck(),
      corsCheck(),
      swaggerCheck(),
      storageCheck(),
      smtpCheck(),
      mpesaCheck(),
      seedPasswordCheck(),
      backupConfigCheck(),
      requiredEnvCheck("DATABASE_URL", "Database URL", "Database"),
      ...metricsChecks(metrics)
    ];

    const summary = {
      total: checks.length,
      passed: checks.filter((check) => check.status === "PASS").length,
      warnings: checks.filter((check) => check.status === "WARN").length,
      failed: checks.filter((check) => check.status === "FAIL").length
    };

    return {
      status: summary.failed > 0 ? "blocked" : summary.warnings > 0 ? "warning" : "ready",
      generatedAt: new Date().toISOString(),
      environment: env.NODE_ENV,
      summary,
      checks,
      manualChecks: manualChecks(),
      metrics
    };
  }
}
