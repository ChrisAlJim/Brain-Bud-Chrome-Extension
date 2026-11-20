// The extension's single choke point for backend calls — the bearer-token
// counterpart of the web app's lib/api.js.
//
// All backend I/O happens HERE, in the service worker, on purpose:
//   - host_permissions covers http://localhost:3000/*, so these fetches bypass
//     CORS (no preflight; response is readable).
//   - the JWT lives in the worker and is attached as a header here, so it never
//     enters a content script / page context where page JS could read it.
// Content scripts ask the worker to make calls via messaging (see index.js).

import { getToken, clearToken } from "./auth.js";

const BACKEND = "http://localhost:3000";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch(path, options = {}) {
  const token = await getToken();

  const res = await fetch(`${BACKEND}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    // Token expired or invalid — drop it so the next action re-triggers login.
    await clearToken();
    throw new ApiError(401, "Not authenticated");
  }
  if (res.status === 204) return null; // e.g. DELETE /ideas/:id

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || "Request failed");
  }
  return data;
}
