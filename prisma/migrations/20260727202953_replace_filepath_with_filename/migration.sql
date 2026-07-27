-- Replace GeneratedDocument.filePath (an on-disk path, incompatible with
-- serverless deployment where local disk is ephemeral) with fileName, a
-- display-only name. The download route now regenerates the .docx on
-- demand from templateId + answers instead of reading a saved file.

-- Add as nullable first so we can backfill existing rows.
ALTER TABLE "GeneratedDocument" ADD COLUMN "fileName" TEXT;

-- Backfill from the old filePath by stripping any directory prefix.
UPDATE "GeneratedDocument" SET "fileName" = regexp_replace("filePath", '^.*/', '');

-- Now enforce NOT NULL and drop the old column.
ALTER TABLE "GeneratedDocument" ALTER COLUMN "fileName" SET NOT NULL;
ALTER TABLE "GeneratedDocument" DROP COLUMN "filePath";
