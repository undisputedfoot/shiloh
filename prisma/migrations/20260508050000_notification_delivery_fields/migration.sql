ALTER TABLE "notification_logs"
ADD COLUMN "attempt_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "last_error" TEXT;

CREATE INDEX "notification_logs_sent_at_idx" ON "notification_logs"("sent_at");

CREATE INDEX "notification_logs_failed_at_idx" ON "notification_logs"("failed_at");
