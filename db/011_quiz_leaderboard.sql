CREATE TABLE IF NOT EXISTS quiz_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text NOT NULL UNIQUE,
 quiz_slug text NOT NULL,
 period text NOT NULL,
 display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 60),
 email text NOT NULL CHECK (char_length(email)<=254),
 questions jsonb NOT NULL CHECK (jsonb_typeof(questions)='array' AND jsonb_array_length(questions)=10),
 answers jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(answers)='array' AND jsonb_array_length(answers)<=10),
 score integer CHECK (score BETWEEN 0 AND 10),
 created_at timestamptz NOT NULL DEFAULT now(),
 completed_at timestamptz,
 hidden boolean NOT NULL DEFAULT false,
 UNIQUE(quiz_slug,period,email)
);
CREATE INDEX IF NOT EXISTS quiz_attempts_rank ON quiz_attempts(quiz_slug,period,score DESC,completed_at,id) WHERE completed_at IS NOT NULL AND hidden=false;
CREATE TABLE IF NOT EXISTS quiz_rate_limits (
 key text PRIMARY KEY, attempts integer NOT NULL, started_at timestamptz NOT NULL DEFAULT now()
);
