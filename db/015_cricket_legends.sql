-- Independent editorial content; does not change existing article or record schemas.
CREATE TABLE IF NOT EXISTS cms_legends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  collection text NOT NULL CHECK (collection IN ('india','world')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  data jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  UNIQUE (collection,slug)
);
CREATE INDEX IF NOT EXISTS cms_legends_public_collection ON cms_legends(collection, updated_at DESC) WHERE status='published';
