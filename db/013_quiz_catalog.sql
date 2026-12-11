-- Preserve all existing attempt rows and widen the original ten-question limits.
ALTER TABLE quiz_attempts DROP CONSTRAINT IF EXISTS quiz_attempts_questions_check;
ALTER TABLE quiz_attempts DROP CONSTRAINT IF EXISTS quiz_attempts_answers_check;
ALTER TABLE quiz_attempts DROP CONSTRAINT IF EXISTS quiz_attempts_score_check;
ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_questions_check CHECK (jsonb_typeof(questions)='array' AND jsonb_array_length(questions) BETWEEN 5 AND 20);
ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_answers_check CHECK (jsonb_typeof(answers)='array' AND jsonb_array_length(answers)<=jsonb_array_length(questions));
ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_score_check CHECK (score BETWEEN 0 AND jsonb_array_length(questions));
CREATE TABLE IF NOT EXISTS quiz_bank (
 id text PRIMARY KEY, prompt text NOT NULL, options jsonb NOT NULL CHECK (jsonb_typeof(options)='array' AND jsonb_array_length(options)=4),
 correct integer NOT NULL CHECK (correct BETWEEN 0 AND 3), category text NOT NULL, difficulty text NOT NULL CHECK (difficulty IN ('easy','medium','hard','mixed')),
 source text NOT NULL, active boolean NOT NULL DEFAULT false, revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS quiz_bank_prompt_unique ON quiz_bank(lower(btrim(prompt)));
CREATE TABLE IF NOT EXISTS quiz_catalog (
 slug text PRIMARY KEY CHECK (slug<>'daily' AND slug<>'leaderboard'), title text NOT NULL, topic text NOT NULL, difficulty text NOT NULL, description text NOT NULL,
 status text NOT NULL CHECK (status IN ('draft','published','archived')), publish_at timestamptz, duration_seconds integer NOT NULL CHECK (duration_seconds BETWEEN 15 AND 600),
 question_ids jsonb NOT NULL CHECK (jsonb_typeof(question_ids)='array'),
 snapshot jsonb CHECK (snapshot IS NULL OR (jsonb_typeof(snapshot)='array' AND jsonb_array_length(snapshot) BETWEEN 5 AND 20)),
 revision integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS quiz_daily (
 day date PRIMARY KEY, questions jsonb NOT NULL CHECK (jsonb_typeof(questions)='array' AND jsonb_array_length(questions) BETWEEN 5 AND 20),
 duration_seconds integer NOT NULL CHECK (duration_seconds BETWEEN 15 AND 600), manual boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);
