import { pool } from "../db/pool.js";
import { HttpError } from "../middleware/errorHandler.js";
import { listUploads } from "./service.js";

// GET /youtube/uploads?pageToken= -> a page of the signed-in user's uploads.
// Reads the stored Google refresh token for this user and hands it to the
// service. A revoked/expired grant surfaces as 412 (not 401) so the web app
// doesn't treat it as "logged out" — it means "reconnect YouTube" (sign in
// again to re-grant), which the picker UIs handle distinctly.
export async function getMyUploads(req, res) {
  const { rows } = await pool.query(
    `SELECT google_refresh_token FROM users WHERE id = $1`,
    [req.userId]
  );
  const refreshToken = rows[0]?.google_refresh_token || null;

  try {
    const result = await listUploads(refreshToken, { pageToken: req.query.pageToken });
    res.json(result);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    const code = err?.response?.data?.error;
    if (code === "invalid_grant" || code === "unauthorized_client") {
      throw new HttpError(412, "YouTube access expired. Sign in again to reconnect.");
    }
    throw err; // genuine server/API fault
  }
}
