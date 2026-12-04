BEGIN;

-- The building blocks a business combines. Empty means "not chosen yet": the
-- app derives the blocks from the setup profile, so nothing changes for
-- businesses that existed before this column.
ALTER TABLE "businesses" ADD COLUMN "offerings" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_offerings_known_check"
    CHECK ("offerings" <@ ARRAY['SELL', 'APPOINTMENTS', 'DROP_OFF', 'QUOTES']::TEXT[]);

COMMIT;
