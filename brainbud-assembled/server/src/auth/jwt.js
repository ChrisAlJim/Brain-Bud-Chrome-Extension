// JWT helpers for the Chrome extension's auth path.
//
// The web app authenticates with the signed session cookie (unchanged). The
// extension can't rely on that cookie cross-site without HTTPS, so it carries
// an Authorization: Bearer <jwt> header instead. This module mints and verifies
// those tokens. The token's `sub` claim IS the user's internal id — the same
// value the session cookie holds — so requireAuth ends up with `req.userId`
// regardless of which credential the caller used.
//
// Symmetric HS256 is fine here: the same backend signs and verifies. (Switch to
// RS256 only if some *other* service needs to verify tokens without the secret.)

import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

const ISSUER = "brainbud";
const AUDIENCE = "brainbud-extension";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days — see README for the refresh-token upgrade

// Mint a token for a logged-in user. Called from the OAuth callback once the
// user row exists and we know this login came from the extension.
export function signExtensionToken(userId) {
  return jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: TTL_SECONDS,
  });
}

// Verify a bearer token. Returns { userId } on success, or null on any failure
// (expired, tampered, wrong issuer/audience, missing). Never throws — callers
// branch on null. Keeping verification total like this means requireAuth stays
// a simple "did we get a user id from cookie OR token?" check.
export function verifyToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, {
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    return { userId: payload.sub };
  } catch {
    return null;
  }
}
