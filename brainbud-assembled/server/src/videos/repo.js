import { HttpError } from "../middleware/errorHandler.js";

// Validates an incoming video metadata object from the client and upserts it
// into the global videos cache. Returns the youtube_id so callers can wire it
// onto an idea. Must be called with a transaction client when part of a larger
// write (e.g. creating an idea), so the video + idea succeed or fail together.
//
// Expected shape:
//   { youtubeId, title, channelName, thumbnailUrl, durationSeconds }
// Only youtubeId is required; the rest is best-effort display metadata.
export async function upsertVideo(client, video) {
  if (!video || typeof video.youtubeId !== "string" || !video.youtubeId.trim()) {
    throw new HttpError(400, "video.youtubeId is required");
  }

  const { youtubeId, title, channelName, thumbnailUrl, durationSeconds } = video;

  await client.query(
    `INSERT INTO videos (youtube_id, title, channel_name, thumbnail_url, duration_seconds, fetched_at)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (youtube_id) DO UPDATE SET
       title            = COALESCE(EXCLUDED.title, videos.title),
       channel_name     = COALESCE(EXCLUDED.channel_name, videos.channel_name),
       thumbnail_url    = COALESCE(EXCLUDED.thumbnail_url, videos.thumbnail_url),
       duration_seconds = COALESCE(EXCLUDED.duration_seconds, videos.duration_seconds),
       fetched_at       = now()`,
    [
      youtubeId.trim(),
      title ?? null,
      channelName ?? null,
      thumbnailUrl ?? null,
      Number.isInteger(durationSeconds) ? durationSeconds : null,
    ]
  );

  return youtubeId.trim();
}
