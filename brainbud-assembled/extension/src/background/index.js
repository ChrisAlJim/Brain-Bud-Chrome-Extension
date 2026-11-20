// Service worker entry point. Owns auth + all backend I/O. Content scripts
// (the watch-page widget, the Ideas modal, the upload watcher — all M2+) never
// hold the token or call the backend directly; they message the worker, which
// keeps the token out of page context and the API calls free of CORS.
//
// Usage from a content script:
//   const { ok, data, error } = await chrome.runtime.sendMessage({
//     type: "API",
//     path: "/ideas",
//     options: { method: "POST", body: JSON.stringify(payload) },
//   });

import { login, getToken } from "./auth.js";
import { apiFetch } from "./api.js";

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    try {
      switch (msg?.type) {
        case "LOGIN":
          await login();
          sendResponse({ ok: true });
          break;

        case "IS_LOGGED_IN":
          sendResponse({ ok: true, loggedIn: Boolean(await getToken()) });
          break;

        case "API":
          sendResponse({
            ok: true,
            data: await apiFetch(msg.path, msg.options),
          });
          break;

        default:
          sendResponse({ ok: false, error: "Unknown message type" });
      }
    } catch (err) {
      sendResponse({ ok: false, error: err.message, status: err.status });
    }
  })();

  return true; // keep the message channel open for the async response
});
