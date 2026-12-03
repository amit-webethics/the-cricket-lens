ALTER TABLE cms_media
  DROP CONSTRAINT IF EXISTS cms_media_bytes_check,
  ADD CONSTRAINT cms_media_bytes_check CHECK (octet_length(bytes) <= 4194304);
