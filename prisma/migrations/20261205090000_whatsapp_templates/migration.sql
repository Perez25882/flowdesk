BEGIN;

ALTER TABLE "businesses" ADD COLUMN "waTemplates" JSONB;
ALTER TABLE "businesses" ADD COLUMN "waTemplatesCheckedAt" TIMESTAMP(3);

COMMIT;
