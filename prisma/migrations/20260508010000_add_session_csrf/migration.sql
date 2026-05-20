-- Add CSRF token hash storage for database-backed cookie sessions.
ALTER TABLE "sessions" ADD COLUMN "csrf_token_hash" TEXT NOT NULL DEFAULT '';

-- Remove the transitional default so every new session must explicitly set a CSRF token hash.
ALTER TABLE "sessions" ALTER COLUMN "csrf_token_hash" DROP DEFAULT;
