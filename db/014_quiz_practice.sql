-- Anonymous practice rounds are deliberately separate from public ranked attempts.
CREATE TABLE IF NOT EXISTS quiz_practice_attempts (
 token_hash text PRIMARY KEY, questions jsonb NOT NULL CHECK(jsonb_typeof(questions)='array' AND jsonb_array_length(questions) BETWEEN 5 AND 20),
 seconds_per_question integer NOT NULL CHECK(seconds_per_question IN (10,15,20,30)),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 completed_at timestamptz, result jsonb
);
CREATE INDEX IF NOT EXISTS quiz_practice_created ON quiz_practice_attempts(created_at);
