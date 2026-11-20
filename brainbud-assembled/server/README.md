# BrainBud backend

Express + PostgreSQL API for capturing YouTube-inspired video ideas and closing
the loop when the idea becomes a real upload.

## What's here

```
brainbud-backend/
├── migrations/001_init.sql      # users, videos, ideas tables
├── src/
│   ├── index.js                 # server entry point
│   ├── app.js                   # express app: middleware, CORS, sessions, routes
│   ├── config/env.js            # env loading + validation
│   ├── db/pool.js               # pg pool + withTransaction helper
│   ├── db/migrate.js            # runs the SQL migration
│   ├── middleware/auth.js       # requireAuth (reads session)
│   ├── middleware/errorHandler.js
│   ├── auth/google.js           # Google OAuth client + scopes
│   ├── auth/routes.js           # /auth/google, /callback, /me, /logout
│   ├── ideas/routes.js          # CRUD + /link loop-closer
│   └── videos/repo.js           # shared video-cache upsert
├── .env.example
└── package.json
```

## Terminal setup, step by step

### 1. Install dependencies
This project already has a `package.json`, so you just install:

```bash
cd brainbud-backend
npm install
```

> For reference, the equivalent from-scratch commands would have been:
> ```bash
> npm init -y
> npm install express pg cookie-session cors dotenv google-auth-library
> npm install --save-dev nodemon
> ```

### 2. Get PostgreSQL running and create the database
If Postgres is installed locally:

```bash
createdb brainbud
```

Or with Docker (no local install needed):

```bash
docker run --name brainbud-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=brainbud -p 5432:5432 -d postgres:16
```

### 3. Configure environment

```bash
cp .env.example .env
```

Then edit `.env`:
- `PGUSER` / `PGPASSWORD` / `PGDATABASE` — your local Postgres credentials.
  `PGDATABASE` should be `brainbud`. (These `PG*` vars are read automatically;
  no connection string needed for local dev. For a hosted DB later, set
  `PG_CONNECTION_STRING` instead and the `PG*` vars are ignored.)
- `SESSION_SECRET` — generate one:
  ```bash
  openssl rand -hex 32
  ```
- The three `GOOGLE_*` values come from step 4.

### 4. Set up Google OAuth credentials
1. Go to the [Google Cloud Console](https://console.cloud.google.com/), create a project.
2. **APIs & Services → OAuth consent screen** — configure it, add yourself as a test user, and add these scopes: `openid`, `userinfo.email`, `userinfo.profile`, `youtube.readonly`.
3. **APIs & Services → Library** — enable the **YouTube Data API v3**.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application**.
5. Under **Authorized redirect URIs**, add exactly:
   `http://localhost:3000/auth/google/callback`
6. Copy the client ID and secret into `.env`.

### 5. Run the migration (creates the tables)

```bash
npm run migrate
```

### 6. Start the server

```bash
npm run dev      # auto-reloads on changes (nodemon)
# or: npm start
```

You should see `BrainBud backend listening on http://localhost:3000`.

## Testing the flow

1. **Log in:** open `http://localhost:3000/auth/google` in a browser. Approve
   the consent screen. You'll be redirected to `POST_LOGIN_REDIRECT` and a
   session cookie is set. (For API testing, do this in the same browser, or use
   Postman with "send cookies" enabled.)
2. **Check identity:** `GET http://localhost:3000/auth/me`
3. **Create an idea:**
   ```bash
   POST /ideas
   {
     "name": "Knife skills speedrun",
     "description": "Try the brunoise technique from this video",
     "sourceTimestampSeconds": 312,
     "sourceVideo": {
       "youtubeId": "dQw4w9WgXcQ",
       "title": "Pro chef knife skills",
       "channelName": "Cooking Co",
       "thumbnailUrl": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
       "durationSeconds": 600
     }
   }
   ```
4. **Watch-page showcase:** `GET /ideas?sourceVideoId=dQw4w9WgXcQ`
5. **Sidebar tab (all ideas):** `GET /ideas`
6. **Close the loop:** `POST /ideas/:id/link` with `{ "madeVideo": { "youtubeId": "...", "title": "..." } }`
   — the idea's `status` flips from `"open"` to `"made"`.

## API summary

| Method | Path                  | Purpose                                  |
|--------|-----------------------|------------------------------------------|
| GET    | `/health`             | Liveness check                           |
| GET    | `/auth/google`        | Start OAuth login                        |
| GET    | `/auth/google/callback` | OAuth redirect target                  |
| GET    | `/auth/me`            | Current logged-in user                   |
| POST   | `/auth/logout`        | Destroy session                          |
| GET    | `/ideas`              | All the user's ideas (sidebar)           |
| GET    | `/ideas?sourceVideoId=` | Ideas for one source video (watch page)|
| GET    | `/ideas/:id`          | One idea                                 |
| POST   | `/ideas`              | Create an idea                           |
| PATCH  | `/ideas/:id`          | Edit name/description/timestamp          |
| POST   | `/ideas/:id/link`     | Attach the made video (close the loop)   |
| DELETE | `/ideas/:id/link`     | Detach the made video (reopen)           |
| DELETE | `/ideas/:id`          | Delete an idea                           |

## Notes / things deferred

- **`status` is derived, not stored** — it's computed from whether a made video
  is linked. No status column exists.
- **Video metadata comes from the client** for now (the extension reads it off
  the YouTube page). Server-side fetching via the YouTube Data API is a later
  refinement; that's also when you'd store a Google **refresh token** so the
  backend can list the user's uploads at link time.
- **Videos are never deleted.** If a source video disappears from YouTube, the
  cached row remains as the last record of it and the idea survives. Don't add
  cleanup logic that cascade-deletes ideas.
- **Production cookies:** when you deploy behind HTTPS, set `NODE_ENV=production`.
  The cookie then becomes `SameSite=None; Secure`, which is required for the
  extension/web app to send it cross-site. `trust proxy` is already enabled in
  prod for hosts like Render/Fly/Railway.
- **Chrome extension origin:** once your extension has an ID, add
  `chrome-extension://<id>` to `ALLOWED_ORIGINS` so its requests pass CORS.
