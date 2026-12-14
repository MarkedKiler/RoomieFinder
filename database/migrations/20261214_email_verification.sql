-- Add email OTP verification columns to users table
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10),
  ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMPTZ;

-- Mark existing seeded accounts as verified so demo accounts continue working
UPDATE public.users
SET is_verified = TRUE
WHERE is_verified = FALSE;

-- Enforce case-insensitive unique email at database level
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
  ON public.users (LOWER(email));
