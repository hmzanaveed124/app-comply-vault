-- Migration: Review Playbook — firm context, schedule, version metadata
-- Additive / non-destructive. Does not rewrite historical observations.

CREATE TYPE "FirmContextStatus" AS ENUM (
  'UNKNOWN',
  'DRAFT',
  'VERIFIED',
  'STALE',
  'UNAVAILABLE'
);

CREATE TYPE "ReviewPlaybookCadence" AS ENUM (
  'DAILY',
  'WEEKDAYS',
  'WEEKLY'
);

ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PLAYBOOK_CONTEXT_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PLAYBOOK_SCHEDULE_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PLAYBOOK_VERSION_APPROVED';

ALTER TABLE "FirmProfile"
  ADD COLUMN IF NOT EXISTS "businessActivities" TEXT,
  ADD COLUMN IF NOT EXISTS "registrationJurisdiction" TEXT,
  ADD COLUMN IF NOT EXISTS "adviserRoles" TEXT,
  ADD COLUMN IF NOT EXISTS "compensationArrangements" TEXT,
  ADD COLUMN IF NOT EXISTS "clientTypes" TEXT,
  ADD COLUMN IF NOT EXISTS "interactionTypes" TEXT,
  ADD COLUMN IF NOT EXISTS "contextStatus" "FirmContextStatus" NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "contextVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "contextVerifiedByUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "contextNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "publishedVersionNumber" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "FirmProfileVersion"
  ADD COLUMN IF NOT EXISTS "versionNumber" INTEGER,
  ADD COLUMN IF NOT EXISTS "changeRationale" TEXT,
  ADD COLUMN IF NOT EXISTS "supersededAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "FirmProfileVersion_firmProfileId_versionNumber_key"
  ON "FirmProfileVersion"("firmProfileId", "versionNumber");

ALTER TABLE "Flag"
  ADD COLUMN IF NOT EXISTS "playbookVersionId" TEXT;

CREATE INDEX IF NOT EXISTS "Flag_playbookVersionId_idx"
  ON "Flag"("playbookVersionId");

CREATE TABLE IF NOT EXISTS "ReviewPlaybookSchedule" (
  "id" TEXT NOT NULL,
  "firmProfileId" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "cadence" "ReviewPlaybookCadence" NOT NULL DEFAULT 'DAILY',
  "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
  "reviewerUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "notes" TEXT,
  "preferScheduledReview" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "ReviewPlaybookSchedule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ReviewPlaybookSchedule_firmProfileId_key"
  ON "ReviewPlaybookSchedule"("firmProfileId");

CREATE UNIQUE INDEX IF NOT EXISTS "ReviewPlaybookSchedule_workspaceId_key"
  ON "ReviewPlaybookSchedule"("workspaceId");

CREATE INDEX IF NOT EXISTS "ReviewPlaybookSchedule_workspaceId_idx"
  ON "ReviewPlaybookSchedule"("workspaceId");

ALTER TABLE "ReviewPlaybookSchedule"
  DROP CONSTRAINT IF EXISTS "ReviewPlaybookSchedule_firmProfileId_fkey";

ALTER TABLE "ReviewPlaybookSchedule"
  ADD CONSTRAINT "ReviewPlaybookSchedule_firmProfileId_fkey"
  FOREIGN KEY ("firmProfileId") REFERENCES "FirmProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Correct unsupported ADV Item 13 mappings for fiduciary-duty / suitability.
-- Item 13 is Review of Accounts (Form ADV Part 2A). Historical snapshots are unchanged.
UPDATE "DisclosureCategory"
SET "advItemRef" = 'Advisers Act fiduciary duty (Part 2 Gen. Instr. 3)'
WHERE "slug" = 'fiduciary-duty'
  AND ("advItemRef" IS NULL OR "advItemRef" = 'Part 2A · Item 13');

UPDATE "DisclosureCategory"
SET "advItemRef" = 'Firm suitability / IPS policy (see Part 2A Item 4.C)'
WHERE "slug" = 'suitability'
  AND ("advItemRef" IS NULL OR "advItemRef" = 'Part 2A · Item 13');
