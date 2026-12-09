CREATE TABLE IF NOT EXISTS cms_homepage_news (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 mode text NOT NULL DEFAULT 'automatic' CHECK (mode IN ('automatic','manual')),
 story_ids jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(story_ids)='array' AND jsonb_array_length(story_ids)<=5),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO cms_homepage_news(singleton) VALUES(true) ON CONFLICT DO NOTHING;
