import { OAuth2Client } from "google-auth-library";
import { config } from "../config/env.js";
import { HttpError } from "../middleware/errorHandler.js";

const API = "https://www.googleapis.com/youtube/v3";

// One OAuth client bound to a single user's refresh token. google-auth-library
// auto-refreshes the short-lived access token on each request, so we never
// store or manage access tokens ourselves. A fresh client per call keeps this
// free of shared mutable state across concurrent requests.
function clientFor(refreshToken) {
  const c = new OAuth2Client(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
  c.setCredentials({ refresh_token: refreshToken });
  return c;
}

// ISO-8601 duration ("PT1H2M3S") -> seconds.
function isoToSeconds(iso) {
  if (!iso) return null;
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return null;
  const [, h, mn, s] = m;
  return (Number(h) || 0) * 3600 + (Number(mn) || 0) * 60 + (Number(s) || 0);
}

// Return a page of the signed-in user's uploaded videos, newest first, shaped
// to match the video metadata the rest of the app uses.
//   channels.list(mine)  -> the channel's "uploads" playlist id   (1 unit)
//   playlistItems.list   -> a page of that playlist               (1 unit)
//   videos.list          -> durations for the page, batched       (1 unit)
export async function listUploads(refreshToken, { pageToken } = {}) {
  if (!refreshToken) {
    throw new HttpError(412, "YouTube isn’t connected. Sign in again to grant access.");
  }
  const client = clientFor(refreshToken);

  const ch = await client.request({
    url: `${API}/channels?part=contentDetails&mine=true`,
  });
  const channels = ch.data.items || [];
  if (channels.length === 0) return { videos: [], nextPageToken: null };
  const uploadsId = channels[0].contentDetails.relatedPlaylists.uploads;

  const pl = await client.request({
    url:
      `${API}/playlistItems?part=snippet,contentDetails&maxResults=25&playlistId=${uploadsId}` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""),
  });
  const items = pl.data.items || [];
  const ids = items.map((i) => i.contentDetails.videoId).filter(Boolean);

  const durations = {};
  if (ids.length) {
    const vids = await client.request({
      url: `${API}/videos?part=contentDetails&id=${ids.join(",")}`,
    });
    (vids.data.items || []).forEach((v) => {
      durations[v.id] = isoToSeconds(v.contentDetails?.duration);
    });
  }

  const videos = items.map((i) => {
    const sn = i.snippet || {};
    const id = i.contentDetails.videoId;
    const t = sn.thumbnails || {};
    const thumb = (t.medium || t.high || t.default || {}).url || null;
    return {
      youtubeId: id,
      title: sn.title || null,
      channelName: sn.videoOwnerChannelTitle || sn.channelTitle || null,
      thumbnailUrl: thumb,
      durationSeconds: durations[id] ?? null,
      publishedAt: sn.publishedAt || null,
    };
  });

  return { videos, nextPageToken: pl.data.nextPageToken || null };
}
