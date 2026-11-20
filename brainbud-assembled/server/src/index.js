import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import { createApp } from "./app.js";
import { config } from "./config/env.js";

const app = createApp();

// Boot HTTPS only when both cert files are configured; otherwise plain HTTP
// (unchanged default for same-site dev). HTTPS is what lets the SameSite=None;
// Secure session cookie be set and then sent cross-site by the extension.
const useTls = Boolean(config.tls.keyFile && config.tls.certFile);

// Cross-site cookies are Secure; the browser silently refuses to store a Secure
// cookie sent over plain HTTP. Catch the misconfiguration early instead of
// debugging phantom 401s later.
if (config.crossSiteCookies && !useTls && !config.isProd) {
  console.warn(
    "[warn] CROSS_SITE_COOKIES is on but no TLS cert is configured. SameSite=None\n" +
      "       cookies require Secure, which only works over HTTPS — the session\n" +
      "       cookie will NOT be stored. Set TLS_KEY_FILE and TLS_CERT_FILE."
  );
}

const server = useTls
  ? https.createServer(
      {
        key: fs.readFileSync(config.tls.keyFile),
        cert: fs.readFileSync(config.tls.certFile),
      },
      app
    )
  : http.createServer(app);

const scheme = useTls ? "https" : "http";
server.listen(config.port, () => {
  console.log(`BrainBud backend listening on ${scheme}://localhost:${config.port}`);
});
