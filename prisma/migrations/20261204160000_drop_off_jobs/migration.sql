BEGIN;

-- Drop-off work: items a customer leaves with the business, ready by a date.
-- New tables only; nothing existing changes.
CREATE TYPE "JobStatus" AS ENUM ('RECEIVED', 'IN_PROGRESS', 'READY', 'COLLECTED', 'CANCELLED');

CREATE TABLE "job_types" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "options" JSONB NOT NULL DEFAULT '[]',
    "turnarounds" JSONB NOT NULL DEFAULT '[]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "job_types_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "job_types_lists_check" CHECK (jsonb_typeof("options") = 'array' AND jsonb_typeof("turnarounds") = 'array')
);

CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "jobTypeId" TEXT,
    "reference" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "optionLabel" TEXT,
    "turnaroundLabel" TEXT,
    "price" DECIMAL(12,2),
    "promisedAt" TIMESTAMP(3),
    "status" "JobStatus" NOT NULL DEFAULT 'RECEIVED',
    "notes" TEXT,
    "readyAt" TIMESTAMP(3),
    "collectedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "jobs_reference_format_check" CHECK ("reference" ~ '^FD-J[0-9]{4,}$'),
    CONSTRAINT "jobs_price_check" CHECK ("price" IS NULL OR "price" >= 0)
);

CREATE INDEX "job_types_businessId_active_idx" ON "job_types"("businessId", "active");
CREATE UNIQUE INDEX "job_types_id_businessId_key" ON "job_types"("id", "businessId");
CREATE INDEX "jobs_businessId_status_promisedAt_idx" ON "jobs"("businessId", "status", "promisedAt");
CREATE INDEX "jobs_customerId_idx" ON "jobs"("customerId");
CREATE UNIQUE INDEX "jobs_businessId_reference_key" ON "jobs"("businessId", "reference");

ALTER TABLE "job_types" ADD CONSTRAINT "job_types_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_customerId_businessId_fkey" FOREIGN KEY ("customerId", "businessId") REFERENCES "customers"("id", "businessId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_jobTypeId_businessId_fkey" FOREIGN KEY ("jobTypeId", "businessId") REFERENCES "job_types"("id", "businessId") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
