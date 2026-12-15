-- Add available_slots column to rooms table
ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS available_slots INTEGER NOT NULL DEFAULT 1;

-- Sync existing rooms: rented rooms have 0 slots, available rooms default to 1 slot
UPDATE public.rooms
SET available_slots = CASE WHEN status = 'rented' THEN 0 ELSE GREATEST(available_slots, 1) END;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rooms_available_slots_check'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT rooms_available_slots_check CHECK (available_slots >= 0);
  END IF;
END $$;
