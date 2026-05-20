# Shiloh Backend Deployment Guide

## Required Services

- Node.js 24+
- PostgreSQL 17 or newer
- HTTPS reverse proxy or managed HTTPS platform
- Persistent object storage for production uploads
- SMTP provider for outbound notifications

## Required Environment

Set these through the hosting provider secret manager, not in source control:

- `DATABASE_URL`
- `SESSION_SECRET`
- `FRONTEND_URL`
- `API_BASE_URL`
- `CORS_ORIGINS`
- `MPESA_CONSUMER_KEY`
- `MPESA_CONSUMER_SECRET`
- `MPESA_PASSKEY`
- `MPESA_SHORTCODE`
- `MPESA_CALLBACK_URL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `MAIL_FROM`
- `MAIL_ADMIN_TO`
- `MAIL_PRAYER_TO`
- `MAIL_FINANCE_TO`

## Release Steps

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
& "C:\Program Files\nodejs\npm.cmd" run check:prod
& "C:\Program Files\nodejs\npm.cmd" run prisma:deploy
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" start
```

Run the seed script only for first setup:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run db:seed
```

Change the seeded admin password immediately after first login.

## Notification Processing

The API queues notification logs during public submissions, password reset requests, donation callbacks, and other workflows.

Use `/admin` -> `Notifications` to send a test email, review queued notifications, retry failed notifications, and process the queue manually.

Process pending notifications with:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run notifications:process
```

In production, run this command on a schedule, for example every minute. If `SMTP_HOST` is not set, the log provider marks messages as sent without contacting an SMTP server, which is useful only for local development.

## Maintenance Job

For production, prefer the combined maintenance command on a schedule:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run jobs:maintenance
```

This performs two safe recurring tasks:

- Processes pending and failed notifications.
- Expires stale pending M-Pesa donations after `MPESA_PENDING_TIMEOUT_MINUTES`.

Recommended schedule:

- Every 1 minute for notification-heavy sites.
- Every 5 minutes is acceptable for smaller church traffic.

The command prints one JSON line with notification and donation cleanup counts.

## Database Backups

Run PostgreSQL backups from the server or database maintenance host:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run db:backup
```

Environment settings:

- `BACKUP_DIR`: folder where `.dump` files are written.
- `BACKUP_RETENTION_DAYS`: how long to keep old `.dump` files.
- `PG_DUMP_PATH`: optional full path to `pg_dump`, for example `C:\Program Files\PostgreSQL\18\bin\pg_dump.exe`.

The backup command creates custom-format `pg_dump` files and passes the database password through `PGPASSWORD`, not command-line arguments.

Recommended schedule:

- Daily at minimum.
- Before each production deployment.
- Before manual database maintenance.

Restore example:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" --clean --if-exists --dbname "<DATABASE_URL>" "C:\path\to\backup.dump"
```

Always test restore procedures before launch. A backup that has never been restored is only a hope with a filename.

## M-Pesa Go-Live Check

Use the admin finance screen at `/admin` -> `Donations` to verify Daraja readiness before live giving.

- Sandbox testing needs `MPESA_ENV=sandbox`, sandbox consumer credentials, shortcode, passkey, and a reachable `MPESA_CALLBACK_URL`.
- Production needs `MPESA_ENV=production` and `MPESA_CALLBACK_URL` must be public HTTPS.
- The callback URL should point to `/api/public/donations/mpesa-callback`.
- Never trust frontend payment state; reconcile from the donation status, M-Pesa receipt, and callback record stored by the backend.
- Run `npm run donations:expire-stale` on a schedule, for example every 5 minutes, to close pending STK requests that never receive a callback.
- Finance users can run `/api/admin/donations/:id/mpesa-status` from the admin screen to ask Daraja for the provider status of a pending checkout request.

## Security Checklist

- In the admin dashboard, open `/admin` -> `Go Live` and review the automated checks.
- From the server, run `npm run check:prod`; failed checks return a non-zero exit code.
- Serve the API only through HTTPS.
- Keep `SESSION_SECRET` at least 32 random characters.
- Restrict `CORS_ORIGINS` to the real frontend domains.
- Use secure production M-Pesa credentials only in server environment variables.
- Set `MPESA_CALLBACK_URL` to a public HTTPS API URL.
- Store uploads in durable object storage for production.
- Back up PostgreSQL daily and test restore procedures.
- Keep `.env`, upload files, logs, and generated docs out of git.
- Rotate the seeded admin password before launch.
- Review `/api/admin/audit-logs` after sensitive admin actions.

## Scale Notes

For church traffic around 2,000 users, a single API instance plus managed PostgreSQL is enough if uploads are not stored on the API disk. For higher traffic, run multiple API instances behind a load balancer. Sessions are already database-backed, so horizontal API scaling does not require sticky sessions.
