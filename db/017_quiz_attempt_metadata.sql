ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS country_code text CHECK(country_code IS NULL OR country_code ~ '^[A-Z]{2}$');
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS ip_address inet;
ALTER TABLE quiz_practice_attempts ADD COLUMN IF NOT EXISTS country_code text CHECK(country_code IS NULL OR country_code ~ '^[A-Z]{2}$');
ALTER TABLE quiz_practice_attempts ADD COLUMN IF NOT EXISTS ip_address inet;
CREATE INDEX IF NOT EXISTS quiz_attempts_completed_admin ON quiz_attempts(completed_at DESC,id) WHERE completed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS quiz_practice_completed_admin ON quiz_practice_attempts(completed_at DESC) WHERE completed_at IS NOT NULL;
