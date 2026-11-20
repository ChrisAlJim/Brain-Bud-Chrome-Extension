import dotenv from "dotenv";
dotenv.config();

// Centralised env access so the rest of the app never reads process.env directly.
// Fail fast at startup if anything required is missing.
const required = [
  "SESSION_SECRET",
  "JWT_SECRET", // NEW: signs the extension's bearer tokens
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
];

const missing = required.filter((k) => !process.env[k]);
if (missing.length > 0) {
  console.error(
    `Missing required env vars: ${missing.join(", ")}\n` +
      `Copy .env.example to .env and fill them in.`
  );
  process.exit(1);
}

// Database connection. Two supported styles:
//   - Local dev: the standard PG* vars (PGHOST, PGPORT, PGUSER, PGPASSWORD,
//     PGDATABASE), which node-postgres reads from the environment automatically.
//   - Hosted/prod: a single PG_CONNECTION_STRING (or DATABASE_URL), which takes
//     precedence when set.
const connectionString =
  process.env.PG_CONNECTION_STRING || process.env.DATABASE_URL || null;

if (!connectionString && !process.env.PGDATABASE) {
  console.error(
    "No database configured. Set PG_CONNECTION_STRING (hosted), or the PG* vars\n" +
      "for local dev (at minimum PGDATABASE). See .env.example."
  );
  process.exit(1);
}

export const config = {
  port: parseInt(process.env.PORT || "3000", 10),
  isProd: process.env.NODE_ENV === "production",
  // null => the pg Pool falls back to PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE.
  databaseUrl: connectionString,
  sessionSecret: process.env.SESSION_SECRET,

  // NEW: secret for signing/verifying extension bearer tokens. Generate with
  // `openssl rand -hex 32`. Keep it DISTINCT from SESSION_SECRET.
  jwtSecret: process.env.JWT_SECRET,

  // NEW: the URL the OAuth callback bounces to after an EXTENSION login, with
  // the minted JWT in the fragment. This must equal the value the extension's
  // `chrome.identity.getRedirectURL()` returns — typically
  // `https://<extension-id>.chromiumapp.org/`. It is read from server config
  // (never from the request) so a caller can't turn the callback into an open
  // redirect. Only needed if you support extension login.
  extensionRedirectUri: process.env.EXTENSION_REDIRECT_URI || null,

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
  },
  // Comma-separated list of origins allowed to send credentialed requests.
  // e.g. "http://localhost:5173,chrome-extension://<your-extension-id>"
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  // Where to send the browser after a successful WEB-APP login.
  postLoginRedirect: process.env.POST_LOGIN_REDIRECT || "http://localhost:5173",

  // Optional HTTPS / cross-site-cookie path (read by index.js). NOT needed for
  // the JWT extension auth — leave these unset to run plain HTTP in dev. They
  // only matter if you want the older SameSite=None cookie path for the
  // extension instead of bearer tokens.
  crossSiteCookies: process.env.CROSS_SITE_COOKIES === "true",
  tls: {
    keyFile: process.env.TLS_KEY_FILE || null,
    certFile: process.env.TLS_CERT_FILE || null,
  },
};
