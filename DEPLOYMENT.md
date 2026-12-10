# Deployment guide — Render (backend) + Netlify (frontend) + MongoDB Atlas

Status: **not deployed yet** — nothing below has been executed. Live URLs will be added here after deployment.

| Item | Value |
|---|---|
| Repository | https://github.com/amancantgit/docspace (branch `main`) |
| Backend service name | `docspace-backend` (Render, Web Service, Free) |
| Frontend site name | `docspace-frontend` (Netlify) |
| Backend URL | _pending_ |
| Frontend URL | _pending_ |

Never put secret values in this file, the repo, screenshots or chat.

## 0. Prerequisites
- Code pushed to `main` and `git status` clean. Node 22.12+ locally (see README).
- **MongoDB Atlas → Network Access:** Render has no fixed outbound IP, so the cluster must allow `0.0.0.0/0` (anywhere). This is a security trade-off: access is still protected by the database user's credentials, which is why the DB password must stay secret. Without it the backend cannot connect.
- The `docspace` database already contains the demo users (created by `npm run seed`); no re-seeding is needed.

## 1. Backend → Render
Render dashboard → New → **Web Service** → connect `amancantgit/docspace`.

| Setting | Value |
|---|---|
| Name | `docspace-backend` |
| Branch | `main` |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install --omit=dev` |
| Start Command | `npm start` (runs `node src/server.js`) |
| Health Check Path | `/api/health` |
| Instance type | Free |

Environment variables (names; set values in Render only):
| Name | Required | Notes |
|---|---|---|
| `NODE_VERSION` | yes | `22` |
| `NODE_ENV` | recommended | `production` |
| `MONGODB_URI` | yes | Atlas connection string for the `docspace` database |
| `JWT_SECRET` | yes | new long random string, different from local |
| `CLIENT_ORIGIN` | yes | exact Netlify URL, e.g. `https://docspace-frontend.netlify.app` — **no trailing slash**. Comma-separate to allow several. Set after step 2 |
| `JWT_EXPIRES_IN` | optional | default `7d` |
| `PORT` | no | Render injects it; the app already reads `process.env.PORT` |

`render.yaml` in the repo root is an optional Blueprint (its service name is `docspace-api`); it is **not** used when you create the service by hand as above.

Verify: open `https://<backend>.onrender.com/api/health` → `{"status":"ok",...}`. The Render logs should show `MongoDB connected`. (Free instances sleep when idle; the first request can take 30–60 s.)

Uploaded files are parsed in memory and never written to disk, so no persistent disk is needed.

## 2. Frontend → Netlify
Netlify → Add new project → Import from Git → `amancantgit/docspace`. Create a **new** site; do not reuse an existing one.

| Setting | Value |
|---|---|
| Site name | `docspace-frontend` |
| Branch | `main` |
| Base directory | `frontend` |
| Build command | `npm run build` |
| Publish directory | `frontend/dist` (shown as `dist` relative to the base directory) |

Environment variable — **must be set before the build** (Vite inlines it at build time):
| Name | Value |
|---|---|
| `VITE_API_URL` | `https://<backend>.onrender.com/api` |

If `VITE_API_URL` is missing, the production build deliberately shows a "DocSpace is misconfigured" page instead of guessing a URL. After changing the variable, trigger a new deploy (Deploys → Trigger deploy → Clear cache and deploy).

SPA routing is configured in both `frontend/netlify.toml` and `frontend/public/_redirects` (`/* → /index.html 200`), so refreshing `/docs/<id>` works.

## 3. Connect them
Set Render `CLIENT_ORIGIN` to the exact Netlify URL and save (the service redeploys). CORS is an allow-list, never `*`.

## 4. Production verification checklist
1. `/api/health` returns ok; Render log shows `MongoDB connected`.
2. Netlify URL loads; browser Network tab shows requests going to the Render URL (never `localhost`); no console errors.
3. Log in as `aman.demo@example.com` (password in README) → create a document, rename, format (bold/italic/underline, H1–H3, size, lists), wait for "Saved", refresh → content intact.
4. Import a `.txt` and a `.md` file.
5. Share with `sarah.demo@example.com` as Viewer → log in as Sarah → *Shared With Me* → read-only; switch to Editor → can edit; revoke → access gone.
6. Refresh a nested URL such as `/docs/<id>` → no 404.
7. Delete a test document and confirm the dialog appears.
Use test data only. Change the demo account passwords afterwards if the repo stays public.

## 5. Updating
Push to `main` → both services auto-deploy. Do not commit `.env` or secrets.
