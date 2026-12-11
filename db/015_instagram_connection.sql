-- One editorial Instagram connection; tokens are authenticated-encrypted by the server.
CREATE TABLE IF NOT EXISTS instagram_connection (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 encrypted_token text,
 account_id text,
 username text,
 expires_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((encrypted_token IS NULL AND account_id IS NULL AND username IS NULL AND expires_at IS NULL)
 OR (encrypted_token IS NOT NULL AND account_id IS NOT NULL AND username IS NOT NULL AND expires_at IS NOT NULL))
);
