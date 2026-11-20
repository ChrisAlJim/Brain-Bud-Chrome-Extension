import express from "express";
import cors from "cors";
import cookieSession from "cookie-session";

import { config } from "./config/env.js";
import { authRouter } from "./auth/routes.js";
import { ideasRouter } from "./ideas/routes.js";
import { publicRouter } from "./ideas/publicRoutes.js";
import { youtubeRouter } from "./youtube/routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  // Behind a proxy in prod (Render/Fly/etc.), trust it so Secure cookies work.
  if (config.isProd) app.set("trust proxy", 1);

  app.use(express.json());

  // Credentialed CORS for the WEB APP: a wildcard origin is NOT allowed with
  // credentials, so we echo back only origins on the allowlist and set
  // Access-Control-Allow-Credentials. This is what lets the browser send/receive
  // the session cookie.
  //
  // The EXTENSION does NOT depend on this. Its API calls run in the service
  // worker, which has host_permissions for the backend, so those fetches bypass
  // CORS entirely (no preflight, response readable, token never enters page
  // context). We still allow the Authorization header below so that ANY browser
  // context that does send a preflight (e.g. a content-script call you might add
  // later, or the web app sending a bearer token) isn't rejected. If you ever
  // call the API from a content script, also add `chrome-extension://<id>` to
  // ALLOWED_ORIGINS.
  app.use(
    cors({
      origin(origin, cb) {
        // allow same-origin / curl / Postman / extension service worker (no Origin header)
        if (!origin) return cb(null, true);
        if (config.allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
      // DELTA: explicitly allow the Authorization header for the bearer path.
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  // Sessions via cookie-session: the entire session payload lives in the cookie
  // itself, signed with the secret so the client can't tamper with it. No
  // server-side store needed — we only keep a user id, which fits easily.
  app.use(
    cookieSession({
      name: "session",
      secret: config.sessionSecret,
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
      httpOnly: true,
      sameSite: config.isProd ? "none" : "lax",
      secure: config.isProd,
    })
  );

  app.get("/health", (req, res) => res.json({ ok: true }));
  app.use("/auth", authRouter);
  app.use("/ideas", ideasRouter);
  app.use("/youtube", youtubeRouter); // read user's own uploads (close-the-loop picker)
  app.use("/public", publicRouter); // unauthenticated, token-gated share reads

  app.use(errorHandler);
  return app;
}
