-- Keep historical results intact; only timed attempts have elapsed_ms.
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS deadline_at timestamptz;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS elapsed_ms integer CHECK (elapsed_ms >= 0);
CREATE INDEX IF NOT EXISTS quiz_attempts_timed_rank ON quiz_attempts
 (quiz_slug,period,score DESC,elapsed_ms ASC NULLS LAST,completed_at,id)
 WHERE completed_at IS NOT NULL AND hidden=false;
