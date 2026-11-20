-- M5: shareable ideas.
-- A nullable, unique opaque token. NULL = not shared. Set = anyone with the
-- token can read a redacted view via GET /public/ideas/:token. Using a separate
-- token (not the idea's UUID) means a share link can be revoked — set it back
-- to NULL — without touching the idea, and the private /ideas/:id surface is
-- never exposed by a leaked link.
ALTER TABLE ideas ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE;
