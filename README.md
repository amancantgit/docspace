# DocSpace

A collaborative document editor inspired by Google Docs: rich-text editing, autosave, `.txt`/`.md` import, and
per-document sharing with Viewer/Editor permissions enforced on the backend. Data lives in MongoDB Atlas.

## Features
- Register / login (JWT, bcrypt-hashed passwords)
- Dashboard: Recent, My Documents, Shared With Me, title search, loading/empty/error states, delete confirmation
- Rich-text editor (TipTap): bold, italic, underline, H1–H3, text size, paragraphs, bullet/numbered lists, undo/redo
- Autosave (debounced, only sends when something changed), manual save (button / Ctrl+S), saving / saved / error indicators, last-saved time, flush on navigation/refresh
- Import `.txt` / `.md` (validated: extension, MIME, size ≤ 1 MB, UTF-8, non-empty) → new editable document
- Sharing: owner shares by registered email as **Editor** or **Viewer**, changes permission, revokes access; owner shown on shared docs
- Backend authorization on every document endpoint (not just UI checks)

## Stack
React + Vite + Tailwind CSS v4 + React Router + TipTap + Axios + Lucide · Node + Express + Mongoose + JWT + bcryptjs + Multer + Zod · Vitest + Supertest + React Testing Library

## Structure
```
backend/   src/{config,models,middleware,services,controllers,routes,validators,utils} · scripts/seed.js · tests/
frontend/  src/{api,context,components,pages,test}
```

## Prerequisites
**Node.js 22.12 or newer** (Node 22 LTS recommended; developed on 22.19). This is required by the toolchain: Vite 8 needs `^20.19 || >=22.12` and the backend's Vitest 5 needs `^22.12 || ^24 || >=26`. Check with `node -v`. Also a MongoDB Atlas database (the app uses the `docspace` database).

## Setup
```bash
# backend
cd backend
npm install
cp .env.example .env        # then fill in MONGODB_URI and JWT_SECRET (an existing .env is kept as is)
npm run seed                # optional, idempotent, non-destructive: creates the two demo users + a sample doc
npm run dev                 # or: npm start   → http://localhost:5000  (health: /api/health)

# frontend (second terminal)
cd frontend
npm install
npm run dev                 # → http://localhost:5173  (Vite proxies /api to localhost:5000)
```
Environment (backend `.env`): `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` (default 7d), `CLIENT_ORIGIN` (comma-separated allowed CORS origins, default `http://localhost:5173`).
Frontend: `VITE_API_URL` is optional in local development (the dev server proxies `/api` to `localhost:5000`) but **required for production builds** (e.g. `https://<backend>.onrender.com/api`). A production build without it shows an explicit "DocSpace is misconfigured" screen instead of silently calling the wrong URL.

## Demo accounts (created by `npm run seed`)
| Name | Email | Password |
|---|---|---|
| Aman Demo | aman.demo@example.com | `DocSpace#Demo2026` |
| Sarah Demo | sarah.demo@example.com | `DocSpace#Demo2026` |

Suggested walkthrough: log in as Aman → create a document → Share with `sarah.demo@example.com` → log out → log in as Sarah → *Shared With Me*.
The seed also shares "Welcome to DocSpace" (owner Aman) with Sarah as Viewer.

## Tests
```bash
cd backend  && npm test     # 18 tests, in-memory MongoDB (mongodb-memory-server) — never touches Atlas
cd frontend && npm test     # 12 tests (React Testing Library)
cd frontend && npm run build
```
The first backend run downloads a MongoDB binary for `mongodb-memory-server` (cached afterwards).

## API overview (all under `/api`; JWT in `Authorization: Bearer …`)
| Method | Path | Notes |
|---|---|---|
| POST | /auth/register, /auth/login | returns `{ user, token }` |
| GET | /auth/me | current user |
| POST | /documents | create `{title?, content?}` |
| GET | /documents | documents I own (no content), `?q=&page=&limit=` |
| GET | /documents/shared | docs shared with me (+ owner, permission) |
| GET | /documents/search?q= | owned + shared by title |
| POST | /documents/import | multipart `file` (.txt/.md) → new document |
| GET / PATCH / DELETE | /documents/:id | read (any role) / update (editor+) / delete (owner) |
| GET | /documents/:id/shares | owner + collaborators |
| POST | /documents/:id/share | `{email, permission}` (owner) |
| PATCH / DELETE | /documents/:id/shares/:shareId | change / revoke (owner) |

Errors: `{ "error": { "message": "...", "details"?: [...] } }`. A user with no access gets `404` (existence isn't leaked); a viewer attempting a write gets `403`.

## Known limitations
- No real-time co-editing: last save wins if two editors type simultaneously (no conflict resolution/versioning).
- `.docx` import not implemented (optional in the brief). Markdown import covers headings, lists, bold/italic/strike/code/links, quotes, code blocks; tables/images degrade to text.
- Headings deeper than H3 in Markdown are mapped to H3. Text alignment, colors, fonts, comments, version history and PDF export are not implemented.
- JWT is kept in `localStorage` (simple, XSS-sensitive; an httpOnly cookie would be stronger). No rate limiting or email verification/password reset.
- Search is title-only (regex on a small collection), not full-text.
- Deployment (Netlify/Render) and submission packaging are intentionally **not** done in this phase.
