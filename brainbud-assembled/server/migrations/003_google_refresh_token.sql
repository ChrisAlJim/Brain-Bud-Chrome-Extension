-- M4: linking a made video by picking from the user's own YouTube uploads.
-- To call the YouTube Data API on the user's behalf we need a long-lived
-- credential. We store the Google REFRESH token (obtained at login with
-- access_type=offline + prompt=consent) and exchange it for short-lived access
-- tokens at call time. NULL until the user has logged in since this shipped.
--
-- SECURITY: this is a sensitive secret at rest. For production, encrypt it
-- (e.g. AES-GCM with a key from the environment) rather than storing plaintext.
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_refresh_token TEXT;
