# Shiloh Holiness Global Ministry Backend

Production-grade backend foundation for the Shiloh Holiness Global Ministry church platform.

This repository currently contains the original static frontend prototype plus a new Node.js, TypeScript, Fastify, PostgreSQL, Prisma backend scaffold.

## Phase 1 Scope

Implemented in this phase:

- Strict TypeScript project setup.
- Fastify app factory and server entrypoint.
- Centralized JSON success/error response shape.
- Centralized error handling.
- Pino logging with secret redaction.
- Helmet, CORS, and global rate limiting.
- Swagger/OpenAPI mounted at `/docs`.
- Prisma schema covering the full target platform data model.
- Seed script for admin user and starter church content.
- Dockerfile and Docker Compose for API plus PostgreSQL.
- Health endpoints:
  - `GET /`
  - `GET /health`
  - `GET /health/ready`
- Starter Vitest tests.

The backend and admin workflow are now implemented through Phase 16. Provider credentials, production domains, and deployment infrastructure still need to be supplied by the deployment environment.

## Phase 2 Scope

Implemented in this phase:

- Secure admin login at `POST /api/auth/login`.
- Database-backed session storage in PostgreSQL.
- HTTP-only session cookie.
- Session-bound CSRF token for unsafe authenticated requests.
- Logout at `POST /api/auth/logout`.
- Current admin profile at `GET /api/admin/me`.
- Password reset request and confirmation endpoints.
- Authenticated password change endpoint.
- RBAC middleware for `super_admin`, `editor`, `finance`, `prayer_team`, and `viewer`.
- Login brute-force rate limiting.
- Auth audit logs for login attempts, successes, failures, logout, password reset, and password change.
- Auth, RBAC, and security utility tests.

## Phase 3 Scope

Implemented in this phase:

- Public content APIs:
  - `GET /api/public/site`
  - `GET /api/public/events`
  - `GET /api/public/sermons`
- Admin CRUD for site settings, services, events, sermons, testimonials, and leaders.
- Pagination, search, and publication-status filtering where relevant.
- Draft, published, and archived content workflows.
- Soft-delete behavior for managed content.
- Content create, update, and delete audit logs.
- CSRF protection on unsafe admin write requests.
- RBAC protection so content writes are limited to `super_admin` and `editor`.

## Phase 4 Scope

Implemented in this phase:

- Public submission APIs:
  - `POST /api/public/prayer-requests`
  - `POST /api/public/contact-messages`
  - `POST /api/public/event-registrations`
- Admin workflow APIs for prayer requests, contact messages, and event registrations.
- Status transitions for `PRAYING`, `RESPONDED`, `CONFIRMED`, `CANCELLED`, `ATTENDED`, and archive workflows.
- Assignment support for prayer requests and contact messages.
- Public POST rate limiting using `PUBLIC_POST_RATE_LIMIT_MAX`.
- Honeypot spam protection and basic script/link abuse checks.
- Event registration duplicate detection and capacity checks.
- Pending notification log records for new submissions.
- Audit logs for admin submission workflow changes.
- Additional database indexes for submission lookup and event registration duplicate checks.

## Phase 5 Scope

Implemented in this phase:

- Admin media upload endpoint:
  - `POST /api/admin/media`
- Admin media library APIs:
  - `GET /api/admin/media`
  - `GET /api/admin/media/:id`
  - `DELETE /api/admin/media/:id`
- Multipart upload handling with one-file-per-request limits.
- Byte-signature MIME validation for JPG, PNG, WebP, PDF, MP3, and M4A.
- Per-kind upload size limits from environment variables.
- Image optimization to WebP and thumbnail generation.
- Local storage provider and storage abstraction for later S3/Cloudinary providers.
- Static serving of local uploaded assets from `STORAGE_PUBLIC_BASE_URL`.
- Upload scanning hook with EICAR test-signature rejection.
- Media metadata tracking for original filename, checksum, dimensions, thumbnail URL, uploader, and soft delete.
- Media upload audit logs.

## Phase 6 Scope

Implemented in this phase:

- Public M-Pesa donation APIs:
  - `POST /api/public/donations/initiate`
  - `POST /api/public/donations/mpesa-callback`
- Admin donation APIs:
  - `GET /api/admin/donations`
  - `GET /api/admin/donations/mpesa-readiness`
  - `POST /api/admin/donations/expire-stale`
  - `GET /api/admin/donations/:id`
  - `POST /api/admin/donations/:id/mpesa-status`
  - `PUT /api/admin/donations/:id`
- Safaricom Daraja OAuth client.
- STK Push initiation using server-side credentials only.
- Phone normalization for Kenyan M-Pesa numbers.
- Pending, failed, successful, cancelled, and reconciled donation states.
- Finance reconciliation notes for manual statement review.
- Callback parsing for receipt number, amount, phone number, and transaction date.
- Duplicate callback handling without double-processing successful donations.
- Admin M-Pesa STK status query for pending donation follow-up.
- Stale pending donation expiry job and admin action.
- Raw callback and provider response storage.
- Donation success notification-log queue entries.
- Finance-only admin RBAC for donation management.
- Donation reconciliation audit logs.
- Additional indexes for finance lookup and M-Pesa reconciliation.

Run stale pending cleanup manually or from a scheduler:

```bash
npm run donations:expire-stale
```

## Phase 7 Scope

Implemented in this phase:

- Notification delivery provider abstraction.
- Local log notification provider for development.
- SMTP notification provider for production.
- Notification processing job:
  - `npm run notifications:process`
- Admin notification APIs:
  - `GET /api/admin/notifications`
  - `GET /api/admin/notifications/:id`
  - `POST /api/admin/notifications/:id/send`
  - `POST /api/admin/notifications/process`
- Auto-reply notification queue entries for prayer requests, contact messages, event registrations, and password resets.
- Admin audit-log APIs:
  - `GET /api/admin/audit-logs`
  - `GET /api/admin/audit-logs/:id`
  - `POST /api/admin/audit-logs/export`
- CSRF-protected audit export tracking.
- Deployment guide in `DEPLOYMENT.md`.
- Broader notification, audit, and security tests.

## Phase 8 Scope

Implemented in this phase:

- Admin dashboard workflow for prayer requests, contact messages, and event registrations.
- Admin inbox views for public submissions.
- Status update actions for prayer, contact, and registration records.
- Detail views for each submission type.
- Soft-delete/archive actions from the admin UI.
- Authenticated API wiring from the admin frontend using HTTP-only session cookies and CSRF headers.
- Public frontend form integration for prayer requests, contact messages, and event registrations.
- User-facing success and validation states for public submissions.

## Phase 9 Scope

Implemented in this phase:

- Admin finance dashboard for donations.
- Donation list, detail, status filter, and reconciliation notes.
- Finance actions for reconciling successful M-Pesa payments.
- Admin trigger for M-Pesa STK status checks on pending donations.
- Admin trigger for expiring stale pending donations.
- Public giving form wired to `POST /api/public/donations/initiate`.
- Public donation success and pending-state messaging.
- M-Pesa readiness checks in the admin finance workflow.

## Phase 10 Scope

Implemented in this phase:

- Admin Media Library page for uploaded assets.
- Admin media upload, filtering, preview, open, and delete actions.
- Image, PDF, audio, and thumbnail-aware media rendering in the admin UI.
- Leader management screen with create, edit, delete, and photo selection.
- Backend leader responses now include the selected uploaded photo object.
- Sermon management now supports thumbnail image and audio attachment selection.
- Backend sermon responses now include selected thumbnail and audio media objects.
- Service-level validation prevents assigning non-image media as leader/sermon thumbnails and prevents non-audio media as sermon audio.
- Public website sermon cards render uploaded sermon thumbnails and audio playback when available.
- Public website pastor/leader section renders the uploaded leader photo when available.

## Phase 11 Scope

Implemented in this phase:

- Super-admin-only user management APIs:
  - `GET /api/admin/users`
  - `GET /api/admin/users/:id`
  - `POST /api/admin/users`
  - `PUT /api/admin/users/:id`
  - `POST /api/admin/users/:id/password`
  - `DELETE /api/admin/users/:id`
- Admin Users & Roles screen in the dashboard.
- Create admin accounts for `super_admin`, `editor`, `finance`, `prayer_team`, and `viewer`.
- Edit user name, email, role, and active status.
- Reset another user's password with optional session revocation.
- Soft-delete admin users and revoke their active sessions.
- Safeguards against deleting, deactivating, or changing your own role.
- Safeguards against removing the last active super admin.
- User management audit logging for role/security changes.
- Tests for user endpoint protection, validation, and lockout safeguards.

## Phase 12 Scope

Implemented in this phase:

- Production readiness API:
  - `GET /api/admin/readiness`
- Super-admin-only Go Live page in the admin dashboard.
- Automated checks for:
  - production URLs and HTTPS readiness
  - database host configuration
  - session secret strength and placeholder detection
  - CORS restrictions
  - Swagger exposure
  - upload storage provider
  - SMTP/notification configuration
  - M-Pesa Daraja configuration
  - seed admin password placeholder detection
  - active super-admin accounts
  - pending notifications and pending donations
- Manual go-live confirmations for HTTPS certificates, backups, scheduled jobs, Daraja callback registration, and password rotation.
- Production readiness CLI:
  - `npm run check:prod`
- Tests for readiness endpoint protection and environment-check behavior.

## Phase 13 Scope

Implemented in this phase:

- Admin Notifications screen for email and queue operations.
- Notification queue filters by status, type, and search.
- Queue processing from the admin dashboard.
- Single-notification retry from the admin dashboard.
- Notification detail modal showing recipient, subject, provider, attempts, timestamps, errors, and preview.
- Test email operation:
  - `POST /api/admin/notifications/test`
- Test email logs a notification record and sends it through the configured provider.
- If SMTP is not configured, test email uses the local log provider and clearly reports that SMTP is still missing.
- Admin notification stats for pending, sent, failed, and latest provider.
- Tests for test-notification validation and authentication protection.

## Phase 14 Scope

Implemented in this phase:

- Combined maintenance job for production schedulers:
  - `npm run jobs:maintenance`
- Maintenance job processes pending/failed notifications and expires stale pending M-Pesa donations in one run.
- PostgreSQL backup command:
  - `npm run db:backup`
- Backup command uses `pg_dump` custom-format dumps and keeps the database password out of command-line arguments.
- Backup retention settings:
  - `BACKUP_DIR`
  - `BACKUP_RETENTION_DAYS`
  - `PG_DUMP_PATH`
- `backups/` is ignored by git.
- Admin Go Live page includes copy buttons for maintenance and backup commands.
- Tests for backup filename generation, pg_dump argument safety, and configured pg_dump path handling.

## Phase 15 Scope

Implemented in this phase:

- Role-aware admin sidebar navigation.
- Role-specific landing pages after login:
  - `SUPER_ADMIN` starts at Dashboard.
  - `EDITOR` starts at Events.
  - `FINANCE` starts at Donations.
  - `PRAYER_TEAM` starts at Prayer Requests.
  - `VIEWER` starts at Dashboard with read-only utility access.
- Dashboard quick actions are hidden when the signed-in role cannot access the target page.
- Content publishing controls are hidden for non-content roles and guarded in JavaScript.
- Admin inbox counts only query endpoints the current role can access.
- Sensitive submission inbox reads are now role-limited on the backend:
  - Prayer requests: `SUPER_ADMIN`, `PRAYER_TEAM`
  - Contact messages: `SUPER_ADMIN`, `EDITOR`
- Event registrations: `SUPER_ADMIN`, `EDITOR`
- Tests cover submission workflow RBAC expectations.

## Phase 16 Scope

Implemented in this phase:

- Public website is wired to live backend content from `GET /api/public/site`.
- Public sections now render database-driven services, events, sermons, testimonials, leadership, contact details, giving settings, SEO, and social links.
- Empty public sections show honest empty states instead of stale prototype content after the backend responds.
- Public prayer, contact, event registration, and donation forms submit to backend REST APIs with validation, loading states, and spam honeypots.
- Event registration buttons respect the backend `site.feature_flags.eventRegistrationEnabled` setting.
- Prayer and sermon public availability respect backend feature flags.
- Admin social media fields now publish to backend `site.social` settings.
- Seed data now includes default public social links.
- Browser walkthrough and automated checks cover the final public website behavior.

## Architecture Decisions

The backend uses a feature/module based and layered structure:

```text
src/
  modules/
  common/
  config/
  database/
  middleware/
  plugins/
  utils/
  types/
  jobs/
```

Each business module should contain:

```text
controller.ts
service.ts
repository.ts
routes.ts
schemas.ts
types.ts
validators.ts
```

The backend modules follow this structure for health, auth, public content, and content management features.

## Tradeoffs

- Fastify is used instead of Express because it gives stronger plugin encapsulation, high throughput, schema-friendly routes, and good TypeScript ergonomics.
- Prisma is used as the database contract and migration tool. Raw SQL should be reserved for performance-specific cases only.
- Secure HTTP-only cookie sessions are the planned auth strategy. This is better for this admin CMS than storing JWTs in frontend storage because sessions can be revoked server-side and audited cleanly.
- Docker Compose is the development baseline so PostgreSQL, migrations, and API startup are repeatable.
- Local media storage is implemented first because it works without cloud credentials during development. The storage service is abstracted so S3 or Cloudinary can be added without changing controllers or database workflow code.

## Requirements

- Node.js 24+
- npm
- Docker Desktop or another Docker-compatible runtime
- PostgreSQL if running without Docker

On this Windows machine, use explicit full paths if the system shim shadows Node:

```powershell
& "C:\Program Files\nodejs\node.exe" -v
& "C:\Program Files\nodejs\npm.cmd" -v
```

## Local Setup

Copy the environment template:

```powershell
Copy-Item .env.example .env
```

Install dependencies:

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
```

Start PostgreSQL:

```powershell
docker compose up -d postgres
```

Generate Prisma client:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run prisma:generate
```

Run migrations:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run prisma:migrate
```

Seed starter data:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run db:seed
```

Start the API:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```

Open:

- API root: `http://localhost:4000/`
- Health: `http://localhost:4000/health`
- Readiness: `http://localhost:4000/health/ready`
- Swagger: `http://localhost:4000/docs`

## Verification

```powershell
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" test
& "C:\Program Files\nodejs\npm.cmd" run check:prod
& "C:\Program Files\nodejs\npm.cmd" run jobs:maintenance
& "C:\Program Files\nodejs\npm.cmd" run db:backup
& "C:\Program Files\nodejs\npm.cmd" run build
```

## Production Notes

- Never commit `.env`.
- Set all secrets through the deployment platform.
- Run `npm run prisma:deploy` before starting a production release.
- Use `DEPLOYMENT.md` as the production deployment checklist.
- Run `npm run notifications:process` on a schedule once SMTP is configured.
- Enforce HTTPS at the load balancer or hosting provider.
- Keep `FRONTEND_URL` and `CORS_ORIGINS` restricted to the real website domains.
- Replace the seed admin password immediately after first login.

## Auth API Examples

Login:

```powershell
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$body = @{ email = "admin@shilohholiness.org"; password = "<ADMIN_SEED_PASSWORD>" } | ConvertTo-Json
$login = Invoke-RestMethod -Uri "http://localhost:4000/api/auth/login" -Method Post -Body $body -ContentType "application/json" -WebSession $session
$csrf = $login.data.csrfToken
```

Read the current admin:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/me" -Method Get -WebSession $session
```

Logout:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/auth/logout" -Method Post -Body "{}" -ContentType "application/json" -Headers @{ "x-csrf-token" = $csrf } -WebSession $session
```

For browser frontend integration, keep the session cookie HTTP-only and send the returned `csrfToken` in the `x-csrf-token` header for unsafe admin requests.

## Content API Examples

Read public site content:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/public/site" -Method Get
```

Read public events:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/public/events?page=1&pageSize=10" -Method Get
```

Create an admin service after login:

```powershell
$body = @{
  title = "Sunday Worship"
  description = "Weekly worship service"
  sortOrder = 1
  status = "DRAFT"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/services" `
  -Method Post `
  -Body $body `
  -ContentType "application/json" `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```

## Submission API Examples

Create a prayer request:

```powershell
$body = @{
  firstName = "Jane"
  email = "jane@example.com"
  category = "Healing"
  requestText = "Please pray with my family this week."
  wantsContact = $true
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:4000/api/public/prayer-requests" -Method Post -Body $body -ContentType "application/json"
```

Update a prayer request after login:

```powershell
$body = @{ status = "PRAYING" } | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/prayer-requests/<id>" `
  -Method Put `
  -Body $body `
  -ContentType "application/json" `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```

## Media API Examples

Upload one media file after login:

```powershell
$form = @{
  file = Get-Item "C:\path\to\image.jpg"
  altText = "Sunday worship service"
}

Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/media" `
  -Method Post `
  -Form $form `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```

List uploaded media:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/media?kind=IMAGE&page=1&pageSize=20" -Method Get -WebSession $session
```

## Donation API Examples

Initiate an M-Pesa donation:

```powershell
$body = @{
  amount = 100
  phone = "0712345678"
  donorName = "Jane Member"
  purpose = "Tithe"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:4000/api/public/donations/initiate" -Method Post -Body $body -ContentType "application/json"
```

List donations as `super_admin` or `finance`:

```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/donations?status=SUCCESSFUL&page=1&pageSize=20" -Method Get -WebSession $session
```

Reconcile a successful donation:

```powershell
$body = @{ status = "RECONCILED" } | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/donations/<id>" `
  -Method Put `
  -Body $body `
  -ContentType "application/json" `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```

## Notification API Examples

Process queued notifications as `super_admin`:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/notifications/process" `
  -Method Post `
  -Body (@{ limit = 20 } | ConvertTo-Json) `
  -ContentType "application/json" `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```

Export audit logs as `super_admin`:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:4000/api/admin/audit-logs/export?limit=100" `
  -Method Post `
  -Headers @{ "x-csrf-token" = $csrf } `
  -WebSession $session
```
