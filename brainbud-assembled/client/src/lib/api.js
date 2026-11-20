// Single choke point for every backend call.
//
// Three things the backend requires, enforced here so callers can't forget:
//   1. credentials: 'include' on every request (sends the session cookie)
//   2. JSON content type
//   3. errors normalized to ApiError { status, message } from the
//      backend's { error: string } shape
//
// Login is deliberately NOT here — it's a full-page navigation, not a fetch
// (see AuthContext.login).

export const API_BASE = 'http://localhost:3000';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// The auth layer registers a handler here AFTER bootstrap, so a 401 from any
// later authenticated call drops the user to LOGGED_OUT in one place instead
// of every screen handling expiry itself. Null until registered.
let onUnauthorized = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include', // <-- always send the session cookie
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });

  if (res.status === 204) return null; // e.g. DELETE /ideas/:id

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // Backend errors are always { error: string }.
    const err = new ApiError(res.status, data?.error || 'Request failed');
    if (res.status === 401 && onUnauthorized) onUnauthorized(err);
    throw err;
  }

  return data;
}
