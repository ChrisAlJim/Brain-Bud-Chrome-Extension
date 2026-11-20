// Extension auth: owns the JWT and the login flow. Runs in the service worker.
//
// Login is a top-level OAuth redirect, so we use chrome.identity.launchWebAuthFlow:
// it opens a managed popup, drives the Google consent flow against OUR backend,
// and resolves when the flow redirects to chrome.identity.getRedirectURL()
// (https://<extension-id>.chromiumapp.org/). Our backend bounces there with the
// minted JWT in the URL fragment, which we parse out and store.
//
// IMPORTANT: set the backend's EXTENSION_REDIRECT_URI env var to the value
// chrome.identity.getRedirectURL() returns for this extension (log it once after
// loading the extension). They must match exactly.

const BACKEND = "http://localhost:3000";
const TOKEN_KEY = "bb_token";

export async function getToken() {
  const stored = await chrome.storage.local.get(TOKEN_KEY);
  return stored[TOKEN_KEY] || null;
}

export async function setToken(token) {
  await chrome.storage.local.set({ [TOKEN_KEY]: token });
}

export async function clearToken() {
  await chrome.storage.local.remove(TOKEN_KEY);
}

// Opens Google login and stores the JWT the backend returns. Throws if the user
// cancels or no token comes back.
export async function login() {
  const authUrl = `${BACKEND}/auth/google?client=extension`;

  const redirectedTo = await chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true,
  });

  // redirectedTo looks like: https://<id>.chromiumapp.org/#token=<jwt>
  const fragment = new URL(redirectedTo).hash.slice(1); // drop the leading '#'
  const token = new URLSearchParams(fragment).get("token");
  console.log(token)
  if (!token) throw new Error("Login did not return a token");

  await setToken(token);
  return token;
}
