// Display + URL helpers for ideas. Pure functions, no React, easy to unit test.

// Seconds -> "m:ss" (or "h:mm:ss" past an hour). Returns null when unset.
export function formatTimestamp(totalSeconds) {
  if (totalSeconds == null) return null;
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Use the cached thumbnail if we have one; otherwise derive YouTube's default.
export function thumbnailFor(video) {
  if (!video) return null;
  if (video.thumbnailUrl) return video.thumbnailUrl;
  if (video.youtubeId) return `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;
  return null;
}

// Watch URL, jumping to the captured timestamp when there is one.
export function youtubeWatchUrl(youtubeId, startSeconds) {
  const base = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
  if (startSeconds != null && startSeconds > 0) {
    return `${base}&t=${Math.floor(startSeconds)}s`;
  }
  return base;
}

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

// Accept a full YouTube URL (watch, youtu.be, shorts, embed) or a raw 11-char
// id. Returns the id, or null if nothing usable is found.
export function parseYouTubeId(input) {
  if (!input) return null;
  const trimmed = input.trim();
  if (ID_RE.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return ID_RE.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v && ID_RE.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const i = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'v');
      if (i !== -1 && parts[i + 1] && ID_RE.test(parts[i + 1])) return parts[i + 1];
    }
  } catch {
    return null;
  }
  return null;
}
