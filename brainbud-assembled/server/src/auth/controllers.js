import { pool } from "../db/pool.js";
import { config } from "../config/env.js";
import { buildAuthUrl, exchangeCodeForProfile } from "../auth/google.js";
import { signExtensionToken } from "../auth/jwt.js";

// Each controller is a plain (req, res) handler. The async ones are wrapped
// with asyncHandler at the route layer so thrown errors reach the error
// handler.

// GET /auth/google — redirect the browser to Google's consent screen.
//
// The web app calls this with no query. The extension calls it as
// `/auth/google?client=extension` (via chrome.identity.launchWebAuthFlow). We
// carry ONLY that flag through OAuth `state` — never a caller-supplied redirect
// URL — so the callback can branch without opening an open-redirect hole.
export function startGoogleLogin(req, res) {
  const state =
    req.query.client === "extension" ? "client=extension" : undefined;
  res.redirect(buildAuthUrl(state));
}

// GET /auth/google/callback — exchange ?code, upsert the user keyed by their
// stable google_id, store our internal user id on the session, then either:
//   - (web app)   redirect to POST_LOGIN_REDIRECT, relying on the cookie; or
//   - (extension) mint a JWT and redirect to EXTENSION_REDIRECT_URI with the
//     token in the URL fragment (so it's never sent to a server or logged).
export async function googleCallback(req, res) {
  const { code, error, state } = req.query;
  if (error) return res.status(400).json({ error: String(error) });
  if (!code) return res.status(400).json({ error: "Missing ?code" });

  const profile = await exchangeCodeForProfile(String(code));

  const { rows } = await pool.query(
    `INSERT INTO users (google_id, email, name, picture, google_refresh_token)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (google_id) DO UPDATE SET
       email   = EXCLUDED.email,
       name    = EXCLUDED.name,
       picture = EXCLUDED.picture,
       google_refresh_token =
         COALESCE(EXCLUDED.google_refresh_token, users.google_refresh_token)
     RETURNING id`,
    [profile.googleId, profile.email, profile.name, profile.picture, profile.refreshToken]
  );

  const userId = rows[0].id;
  // Set the session cookie regardless — harmless for the extension flow (its
  // ephemeral auth window is discarded), and it means the same login also works
  // if opened in a normal tab.
  req.session.userId = userId;

  if (state === "client=extension") {
    if (!config.extensionRedirectUri) {
      return res
        .status(500)
        .json({ error: "Extension login is not configured" });
    }
    const token = signExtensionToken(userId);
    return res.redirect(
      `${config.extensionRedirectUri}#token=${encodeURIComponent(token)}`
    );
  }

  res.redirect(config.postLoginRedirect);
}

// GET /auth/me — the current logged-in user's profile. Works for both the
// cookie (web app) and bearer (extension) paths, since requireAuth populates
// req.userId either way.
export async function getMe(req, res) {
  const { rows } = await pool.query(
    `SELECT id, email, name, picture, created_at FROM users WHERE id = $1`,
    [req.userId]
  );
  if (rows.length === 0)
    return res.status(401).json({ error: "Not authenticated" });
  const u = rows[0];
  res.json({
    id: u.id,
    email: u.email,
    name: u.name,
    picture: u.picture,
    createdAt: u.created_at,
  });
}

// POST /auth/logout — clear the session cookie (web app). The extension instead
// drops its stored token client-side; bearer tokens are stateless, so there's
// nothing to clear server-side here. See the README for true server-side
// revocation (token_version) if you need it.
export function logout(req, res) {
  req.session = null;
  res.json({ ok: true });
}
