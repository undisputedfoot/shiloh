ALTER TABLE "media_files"
ADD COLUMN "original_name" TEXT,
ADD COLUMN "thumbnail_storage_key" TEXT,
ADD COLUMN "thumbnail_url" TEXT,
ADD COLUMN "checksum_sha256" TEXT NOT NULL DEFAULT '';

CREATE INDEX "media_files_mime_type_idx" ON "media_files"("mime_type");

CREATE INDEX "media_files_checksum_sha256_idx" ON "media_files"("checksum_sha256");

CREATE INDEX "media_files_created_at_idx" ON "media_files"("created_at");
