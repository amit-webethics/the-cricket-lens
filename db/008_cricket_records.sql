-- Each dataset is an independent snapshot, never a partial replacement of another filter.
CREATE TABLE IF NOT EXISTS cricket_record_datasets (
 stats_type text NOT NULL,
 match_type integer NOT NULL CHECK (match_type IN (1,2,3)),
 record_year integer NOT NULL DEFAULT 0 CHECK (record_year=0 OR record_year BETWEEN 1877 AND 2100),
 team_id integer NOT NULL DEFAULT 0 CHECK (team_id>=0),
 opponent_id integer NOT NULL DEFAULT 0 CHECK (opponent_id>=0),
 headers jsonb NOT NULL CHECK (jsonb_typeof(headers)='array'),
 rows jsonb NOT NULL CHECK (jsonb_typeof(rows)='array'),
 filters jsonb NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (stats_type,match_type,record_year,team_id,opponent_id),
 CHECK (team_id=0 OR opponent_id=0 OR team_id<>opponent_id)
);
CREATE TABLE IF NOT EXISTS cricket_record_sync_attempts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 stats_type text NOT NULL,
 match_type integer NOT NULL,
 record_year integer NOT NULL,
 team_id integer NOT NULL,
 opponent_id integer NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 finished_at timestamptz,
 status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','failed')),
 row_count integer,
 error_message text
);
CREATE INDEX IF NOT EXISTS cricket_record_attempts_started_idx ON cricket_record_sync_attempts(started_at);
-- Single row used to serialize quota reservation across server instances.
CREATE TABLE IF NOT EXISTS cricket_record_sync_lock (id integer PRIMARY KEY CHECK (id=1));
INSERT INTO cricket_record_sync_lock(id) VALUES(1) ON CONFLICT DO NOTHING;
