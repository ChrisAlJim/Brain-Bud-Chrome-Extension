-- BrainBud schema
-- Run with: npm run migrate
-- (Sessions are stored client-side in a signed cookie via cookie-session — no session table needed.)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- provides gen_random_uuid()

-- ---------------------------------------------------------------------------
-- users: one row per Google account that has logged in.
-- The real identity key is google_id (the OAuth 'sub' claim), which never
-- changes. Email can change, so it is NOT unique.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id  TEXT UNIQUE NOT NULL,
  email      TEXT NOT NULL,
  name       TEXT,
  picture    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- videos: a GLOBAL cache of YouTube video metadata, keyed by the YouTube ID.
-- Not owned by any user — two users who save ideas from the same video share
-- one row. Holds the last-known display metadata so the UI never has to hit
-- YouTube to render. Rows are intentionally never deleted (see README:
-- "video disappears" case).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS videos (
  youtube_id       VARCHAR(20) PRIMARY KEY,
  title            TEXT,
  channel_name     TEXT,
  thumbnail_url    TEXT,
  duration_seconds INTEGER,
  fetched_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- ideas: the core entity. References videos TWICE — once as the source that
-- sparked the idea (required) and once as the video the user eventually made
-- (nullable). made_video_id IS NULL means the idea is "open"; a set value
-- means it's "made". Status is DERIVED from this column, never stored.
-- No ON DELETE CASCADE anywhere, so a vanishing video can never delete ideas.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ideas (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  UUID NOT NULL REFERENCES users(id),
  name                     TEXT NOT NULL,
  description              TEXT NOT NULL,
  source_video_id          VARCHAR(20) NOT NULL REFERENCES videos(youtube_id),
  source_timestamp_seconds INTEGER,
  made_video_id            VARCHAR(20) REFERENCES videos(youtube_id),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ideas_user   ON ideas(user_id);
CREATE INDEX IF NOT EXISTS idx_ideas_source ON ideas(user_id, source_video_id);
