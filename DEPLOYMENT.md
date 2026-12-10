# Deployment (Atlas + Render + Netlify)

## 0. MongoDB Atlas
Atlas → Network Access → Add IP Address → **Allow access from anywhere (0.0.0.0/0)** (Render has no fixed IP).

## 1. GitHub
Create an empty repo, then from `DocSpace/`:
    git init && git add . && git commit -m "DocSpace" && git branch -M main
    git remote add origin <your-repo-url> && git push -u origin main
(`.env` is git-ignored; verify with `git status` that no .env is staged.)

## 2. Backend → Render
New → Web Service → pick the repo. Root Directory `backend`, Build `npm install --omit=dev`, Start `npm start`,
Health check path `/api/health`. Environment variables:
- `MONGODB_URI` = your Atlas URI (same as backend/.env)
- `JWT_SECRET` = long random string
- `CLIENT_ORIGIN` = (set after step 3) the Netlify URL, no trailing slash
- `NODE_VERSION` = 22
Deploy, then open `https://<service>.onrender.com/api/health` → `{"status":"ok"}`.
(Free tier sleeps after inactivity: first request can take ~30-60 s.)

## 3. Frontend → Netlify
Add new site → Import from Git → same repo. Base directory `frontend`, Build `npm run build`, Publish `dist`.
Environment variable (must be set BEFORE the build): `VITE_API_URL` = `https://<service>.onrender.com/api`
Deploy → you get `https://<name>.netlify.app`.

## 4. Connect them
Render → Environment → `CLIENT_ORIGIN` = `https://<name>.netlify.app` → save (service redeploys).
If you change VITE_API_URL later, trigger a new Netlify deploy (it is baked in at build time).

## 5. Verify
Open the Netlify URL → login `aman.demo@example.com` / `DocSpace#Demo2026` → create doc → share with Sarah → login as Sarah.
Demo users already exist in Atlas (same database). Refreshing `/docs/<id>` must not 404 (SPA redirect).
