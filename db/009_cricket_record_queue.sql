CREATE TABLE IF NOT EXISTS cricket_record_queue (
 stats_type text NOT NULL,
 match_type integer NOT NULL CHECK (match_type IN (1,2,3)),
 record_year integer NOT NULL DEFAULT 0,
 team_id integer NOT NULL DEFAULT 0,
 opponent_id integer NOT NULL DEFAULT 0,
 priority integer NOT NULL,
 refresh_days integer NOT NULL CHECK (refresh_days>0),
 due_at timestamptz NOT NULL DEFAULT now(),
 lease_token text,
 lease_until timestamptz,
 failures integer NOT NULL DEFAULT 0,
 last_error text,
 last_success timestamptz,
 PRIMARY KEY(stats_type,match_type,record_year,team_id,opponent_id),
 CHECK(team_id=0 OR opponent_id=0 OR team_id<>opponent_id)
);
CREATE INDEX IF NOT EXISTS cricket_record_queue_due ON cricket_record_queue(due_at,priority);
CREATE TABLE IF NOT EXISTS cricket_record_queue_settings (
 id integer PRIMARY KEY CHECK(id=1),
 paused boolean NOT NULL DEFAULT false
);
INSERT INTO cricket_record_queue_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
ALTER TABLE cricket_record_datasets ADD COLUMN IF NOT EXISTS player_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
