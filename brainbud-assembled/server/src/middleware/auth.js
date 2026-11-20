// Gate for protected routes. Accepts EITHER credential:
//   - Web app: the signed session cookie (verified upstream by cookie-session;
//     here we just read the user id it stored at login).
//   - Extension: an Authorization: Bearer <jwt> header.
//
// The authenticated user id NEVER comes from the request body or query — only
// from the server-trusted session OR a token we ourselves signed. Both paths
// converge on the same internal user id, so downstream controllers don't care
// which one was used.
import { verifyToken } from "../auth/jwt.js";

export function requireAuth(req, res, next) {
  // 1. Session cookie (web app).
  let userId = req.session?.userId ?? null;

  // 2. Bearer token (extension), only if there was no valid session.
  if (!userId) {
    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    userId = verifyToken(token)?.userId ?? null;
  }

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  req.userId = userId;
  next();
}
