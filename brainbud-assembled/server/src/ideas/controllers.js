import crypto from "node:crypto";
import { pool, withTransaction } from "../db/pool.js";
import { HttpError } from "../middleware/errorHandler.js";
import { upsertVideo } from "../videos/repo.js";

// Shared SELECT that joins both video references. Source is an inner join
// (always present); made video is a left join (may be null = open idea).
const SELECT_IDEA = `
  SELECT
    i.id, i.name, i.description, i.source_timestamp_seconds,
    i.source_video_id, i.made_video_id, i.share_token, i.created_at, i.updated_at,
    sv.title AS sv_title, sv.channel_name AS sv_channel,
    sv.thumbnail_url AS sv_thumb, sv.duration_seconds AS sv_duration,
    mv.title AS mv_title, mv.channel_name AS mv_channel,
    mv.thumbnail_url AS mv_thumb, mv.duration_seconds AS mv_duration
  FROM ideas i
  JOIN videos sv ON sv.youtube_id = i.source_video_id
  LEFT JOIN videos mv ON mv.youtube_id = i.made_video_id
`;

// Map a joined DB row into the API response shape. Status is DERIVED here from
// whether a made video is linked — it is never stored in the database.
function toIdea(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sourceVideo: {
      youtubeId: row.source_video_id,
      title: row.sv_title,
      channelName: row.sv_channel,
      thumbnailUrl: row.sv_thumb,
      durationSeconds: row.sv_duration,
    },
    sourceTimestampSeconds: row.source_timestamp_seconds,
    madeVideo: row.made_video_id
      ? {
          youtubeId: row.made_video_id,
          title: row.mv_title,
          channelName: row.mv_channel,
          thumbnailUrl: row.mv_thumb,
          durationSeconds: row.mv_duration,
        }
      : null,
    status: row.made_video_id ? "made" : "open", // derived
    shareToken: row.share_token, // null = not shared; owner-only field
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Redacted view for the PUBLIC share endpoint. Deliberately omits everything
// that isn't needed to render the share page: no id, no owner, no share token,
// no timestamps. Just the idea and its videos.
function toPublicIdea(row) {
  return {
    name: row.name,
    description: row.description,
    sourceVideo: {
      youtubeId: row.source_video_id,
      title: row.sv_title,
      channelName: row.sv_channel,
      thumbnailUrl: row.sv_thumb,
      durationSeconds: row.sv_duration,
    },
    sourceTimestampSeconds: row.source_timestamp_seconds,
    madeVideo: row.made_video_id
      ? {
          youtubeId: row.made_video_id,
          title: row.mv_title,
          channelName: row.mv_channel,
          thumbnailUrl: row.mv_thumb,
          durationSeconds: row.mv_duration,
        }
      : null,
    status: row.made_video_id ? "made" : "open",
  };
}

// GET /ideas                -> all the user's ideas (sidebar tab)
// GET /ideas?sourceVideoId= -> only ideas sparked by one video (watch page)
export async function listIdeas(req, res) {
  const { sourceVideoId } = req.query;
  const params = [req.userId];
  let where = `WHERE i.user_id = $1`;
  if (sourceVideoId) {
    params.push(String(sourceVideoId));
    where += ` AND i.source_video_id = $2`;
  }
  const { rows } = await pool.query(
    `${SELECT_IDEA} ${where} ORDER BY i.created_at DESC`,
    params
  );
  res.json(rows.map(toIdea));
}

// GET /ideas/:id -> single idea (scoped to the owner)
export async function getIdea(req, res) {
  const { rows } = await pool.query(
    `${SELECT_IDEA} WHERE i.id = $1 AND i.user_id = $2`,
    [req.params.id, req.userId]
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");
  res.json(toIdea(rows[0]));
}

// POST /ideas -> create an idea.
// Body: { name, description, sourceVideo: {youtubeId, ...}, sourceTimestampSeconds? }
// Upserts the source video and inserts the idea in one transaction.
export async function createIdea(req, res) {
  const { name, description, sourceVideo, sourceTimestampSeconds } = req.body || {};
  if (typeof name !== "string" || !name.trim())
    throw new HttpError(400, "name is required");
  if (typeof description !== "string" || !description.trim())
    throw new HttpError(400, "description is required");

  let ts = null;
  if (sourceTimestampSeconds != null) {
    if (!(Number.isInteger(sourceTimestampSeconds) && sourceTimestampSeconds >= 0))
      throw new HttpError(400, "sourceTimestampSeconds must be a non-negative integer");
    ts = sourceTimestampSeconds;
  }

  const idea = await withTransaction(async (client) => {
    const sourceId = await upsertVideo(client, sourceVideo);
    const { rows } = await client.query(
      `INSERT INTO ideas (user_id, name, description, source_video_id, source_timestamp_seconds)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [req.userId, name.trim(), description.trim(), sourceId, ts]
    );
    const created = await client.query(`${SELECT_IDEA} WHERE i.id = $1`, [rows[0].id]);
    return created.rows[0];
  });

  res.status(201).json(toIdea(idea));
}

// PATCH /ideas/:id -> edit name / description / timestamp. Only provided fields change.
export async function updateIdea(req, res) {
  const { name, description, sourceTimestampSeconds } = req.body || {};
  const sets = [];
  const params = [];
  let n = 1;

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim())
      throw new HttpError(400, "name must be a non-empty string");
    sets.push(`name = $${n++}`);
    params.push(name.trim());
  }
  if (description !== undefined) {
    if (typeof description !== "string" || !description.trim())
      throw new HttpError(400, "description must be a non-empty string");
    sets.push(`description = $${n++}`);
    params.push(description.trim());
  }
  if (sourceTimestampSeconds !== undefined) {
    if (
      sourceTimestampSeconds !== null &&
      !(Number.isInteger(sourceTimestampSeconds) && sourceTimestampSeconds >= 0)
    )
      throw new HttpError(400, "sourceTimestampSeconds must be a non-negative integer or null");
    sets.push(`source_timestamp_seconds = $${n++}`);
    params.push(sourceTimestampSeconds);
  }

  if (sets.length === 0) throw new HttpError(400, "No updatable fields provided");
  sets.push(`updated_at = now()`);

  params.push(req.params.id, req.userId);
  const { rows } = await pool.query(
    `UPDATE ideas SET ${sets.join(", ")}
     WHERE id = $${n++} AND user_id = $${n}
     RETURNING id`,
    params
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");

  const updated = await pool.query(`${SELECT_IDEA} WHERE i.id = $1`, [rows[0].id]);
  res.json(toIdea(updated.rows[0]));
}

// POST /ideas/:id/link -> the loop-closer. Attach the video the user made.
// Body: { madeVideo: {youtubeId, ...} }. Flips derived status to "made".
export async function linkMadeVideo(req, res) {
  const { madeVideo } = req.body || {};

  const idea = await withTransaction(async (client) => {
    const owned = await client.query(`SELECT id FROM ideas WHERE id = $1 AND user_id = $2`, [
      req.params.id,
      req.userId,
    ]);
    if (owned.rows.length === 0) throw new HttpError(404, "Idea not found");

    const madeId = await upsertVideo(client, madeVideo);
    await client.query(`UPDATE ideas SET made_video_id = $1, updated_at = now() WHERE id = $2`, [
      madeId,
      req.params.id,
    ]);
    const updated = await client.query(`${SELECT_IDEA} WHERE i.id = $1`, [req.params.id]);
    return updated.rows[0];
  });

  res.json(toIdea(idea));
}

// DELETE /ideas/:id/link -> un-link a made video, reopening the idea.
export async function unlinkMadeVideo(req, res) {
  const { rows } = await pool.query(
    `UPDATE ideas SET made_video_id = NULL, updated_at = now()
     WHERE id = $1 AND user_id = $2 RETURNING id`,
    [req.params.id, req.userId]
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");
  const updated = await pool.query(`${SELECT_IDEA} WHERE i.id = $1`, [rows[0].id]);
  res.json(toIdea(updated.rows[0]));
}

// DELETE /ideas/:id -> delete an idea (the user's own record).
export async function deleteIdea(req, res) {
  const { rows } = await pool.query(
    `DELETE FROM ideas WHERE id = $1 AND user_id = $2 RETURNING id`,
    [req.params.id, req.userId]
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");
  res.status(204).end();
}

// POST /ideas/:id/share -> make the idea shareable. Generates an opaque token
// the first time and is idempotent thereafter (COALESCE keeps any existing
// token, so the same link comes back on repeat calls). Returns the idea, now
// carrying shareToken; the client builds the URL as <web-app>/i/<token>.
export async function shareIdea(req, res) {
  const token = crypto.randomBytes(12).toString("base64url");
  const { rows } = await pool.query(
    `UPDATE ideas SET share_token = COALESCE(share_token, $1)
     WHERE id = $2 AND user_id = $3 RETURNING id`,
    [token, req.params.id, req.userId]
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");
  const updated = await pool.query(`${SELECT_IDEA} WHERE i.id = $1`, [rows[0].id]);
  res.json(toIdea(updated.rows[0]));
}

// DELETE /ideas/:id/share -> revoke. The link stops working immediately; the
// idea is untouched and can be re-shared (a new token) later.
export async function unshareIdea(req, res) {
  const { rows } = await pool.query(
    `UPDATE ideas SET share_token = NULL WHERE id = $1 AND user_id = $2 RETURNING id`,
    [req.params.id, req.userId]
  );
  if (rows.length === 0) throw new HttpError(404, "Idea not found");
  const updated = await pool.query(`${SELECT_IDEA} WHERE i.id = $1`, [rows[0].id]);
  res.json(toIdea(updated.rows[0]));
}

// GET /public/ideas/:token -> the only UNauthenticated idea read. Looked up by
// share token (never by id), returns the redacted view. 404 when the token is
// unknown or has been revoked.
export async function getPublicIdea(req, res) {
  const { rows } = await pool.query(`${SELECT_IDEA} WHERE i.share_token = $1`, [
    req.params.token,
  ]);
  if (rows.length === 0) throw new HttpError(404, "This shared idea isn’t available");
  res.json(toPublicIdea(rows[0]));
}
