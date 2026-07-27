-- Add a unique constraint to Template.name
-- This is required for Prisma's upsert to work when matching by name.
-- Upsert needs a unique field in the `where` clause so it can safely
-- find exactly one existing row (or know none exists).

ALTER TABLE "Template" ADD CONSTRAINT "Template_name_key" UNIQUE ("name");
