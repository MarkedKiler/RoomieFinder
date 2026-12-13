-- Run ONCE against the existing PostgreSQL database, after taking a backup.
-- Both integers and values with 1-2 decimal places are supported.
BEGIN;
ALTER TABLE public.rooms ALTER COLUMN price TYPE NUMERIC(14,2);
ALTER TABLE public.roommate_posts ALTER COLUMN price TYPE NUMERIC(14,2);
COMMIT;
