# BrainBud — local testing runbook

Run order: Postgres + Google OAuth setup → backend → web app → extension →
end-to-end. Steps marked (MANUAL) aren't terminal commands.

## 0. Prerequisites (MANUAL, one-time)
- Node 18+ and npm.
- PostgreSQL installed and running locally.
- A Google Cloud project (for OAuth). See step 3.

## 1. Backend
    cd server
    npm install
    npm install jsonwebtoken        # added in M0 (bearer tokens)

Create the database:
    createdb brainbud               # or: psql -U postgres -c "CREATE DATABASE brainbud;"

Configure env:
    cp .env.example .env            # then edit .env (see values below)

Fill .env:
    PORT=3000
    NODE_ENV=development
    PGHOST=localhost
    PGPORT=5432
    PGDATABASE=brainbud
    PGUSER=<your pg user>
    PGPASSWORD=<your pg password>
    SESSION_SECRET=<paste: openssl rand -hex 32>
    JWT_SECRET=<paste: openssl rand -hex 32>     # MUST differ from SESSION_SECRET
    GOOGLE_CLIENT_ID=<from step 3>
    GOOGLE_CLIENT_SECRET=<from step 3>
    GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback
    ALLOWED_ORIGINS=http://localhost:5173
    POST_LOGIN_REDIRECT=http://localhost:5173
    EXTENSION_REDIRECT_URI=                       # leave blank; fill in step 5

Generate two secrets:
    openssl rand -hex 32            # -> SESSION_SECRET
    openssl rand -hex 32            # -> JWT_SECRET

Migrate + run:
    npm run migrate                 # applies 001, 002, 003
    npm run dev                     # http://localhost:3000

Smoke test (new terminal):
    curl http://localhost:3000/health        # -> {"ok":true}

## 2. Web app
    cd client
    npm install
    npm run dev                     # http://localhost:5173

If the build/dev fails with a rollup native-module error (node_modules built on
another OS):
    rm -rf node_modules package-lock.json && npm install

## 3. Google Cloud Console (MANUAL, one-time)
- APIs & Services → Credentials → Create OAuth client ID → Web application.
- Authorized redirect URI: http://localhost:3000/auth/google/callback
- Copy the Client ID + Secret into server/.env, restart the backend.
- APIs & Services → Library → enable "YouTube Data API v3".
- OAuth consent screen → add your Google account under Test users.
(Scopes used: openid, email, profile, youtube.readonly — no special approval
needed while in testing with your own account as a test user.)

## 4. First login (web)
- Open http://localhost:5173 → "Sign in with Google" → consent → you land back
  on the (empty) dashboard. A 401 on /auth/me before login is normal.

## 5. Extension (Chrome) (MANUAL)
- chrome://extensions → enable Developer mode → Load unpacked → pick the
  `extension/` folder.
- On the extension card, click "Inspect views: service worker", and in that
  console run:
      chrome.identity.getRedirectURL()
  It prints https://<extension-id>.chromiumapp.org/
- Put that exact value in server/.env as EXTENSION_REDIRECT_URI=..., then
  restart the backend (Ctrl+C in the backend terminal, then `npm run dev`).
- Back on chrome://extensions, click Reload on the BrainBud card.

## 6. End-to-end test
1. Open any YouTube video. Click the BrainBud toolbar icon → sign in if asked →
   write an idea + notes → Save idea. (If the popup closes when the Google
   window opens, reopen it after signing in.)
2. Reload http://localhost:5173 → the idea appears as "open".
3. On YouTube, click the "Ideas" button (top-right) → the modal lists it.
4. In the modal, on the open idea → "Link a video" → pick one of your uploads →
   "Loop closed". The idea is now "made".
5. Dashboard now shows it as made, with the made video.
6. Click "Share" / "Copy link" on a card (or in the modal) → open the copied
   http://localhost:5173/i/<token> link, even in a private window → the public
   share page renders. "Unshare" makes the link 404.

## Troubleshooting
- 401 on every authenticated call (web): ALLOWED_ORIGINS must include
  http://localhost:5173, and the browser must send the cookie (it does via the
  app's api() wrapper). Make sure backend NODE_ENV is not "production" in dev.
- Extension can't sign in: EXTENSION_REDIRECT_URI must equal
  chrome.identity.getRedirectURL() exactly; restart the backend after setting it.
- Uploads picker says "Reconnect YouTube": you logged in before M4 added the
  refresh token — sign in again to store it.
- CORS error in console: origin mismatch — check ALLOWED_ORIGINS and that the
  web app is on :5173 (vite is pinned to strictPort).
- migrate fails: Postgres isn't running, or PG* creds are wrong.
