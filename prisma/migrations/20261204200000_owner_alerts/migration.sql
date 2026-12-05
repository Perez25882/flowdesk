BEGIN;

ALTER TABLE "businesses"
  ADD COLUMN "notifyOnNeedsYou" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notifyOnBooking" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "alertByEmail" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "push_subscriptions_endpoint_check" CHECK ("endpoint" LIKE 'https://%')
);

CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");
CREATE INDEX "push_subscriptions_businessId_idx" ON "push_subscriptions"("businessId");
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_businessId_fkey"
  FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
