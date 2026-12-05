BEGIN;

ALTER TABLE "businesses" ADD COLUMN "calendarTokenHash" TEXT;
CREATE UNIQUE INDEX "businesses_calendarTokenHash_key" ON "businesses"("calendarTokenHash");

COMMIT;
