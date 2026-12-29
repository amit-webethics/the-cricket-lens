-- Only explicitly opted-in results can participate in country rankings.
-- Existing private country metadata is never backfilled into public rankings.
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS public_country_code text
 CHECK(public_country_code IS NULL OR public_country_code ~ '^[A-Z]{2}$');
CREATE INDEX IF NOT EXISTS quiz_attempts_public_country_rank
 ON quiz_attempts(public_country_code,email,completed_at DESC)
 WHERE public_country_code IS NOT NULL AND completed_at IS NOT NULL AND hidden=false;
