# Architecture

## Overview
Single-page React app → REST/JSON API (Express) → MongoDB Atlas (`docspace` DB). The browser holds only the auth token;
all documents, content and permissions are persisted server-side.

```
React (Vite, TipTap) ──axios + JWT──▶ Express ──Mongoose──▶ MongoDB Atlas
                                       ├─ middleware: helmet, cors, json(5mb), authenticate
                                       ├─ routes → controllers → services (access, importer)
                                       └─ zod validators, central error handler
```

## Backend (`backend/src`)
- `config/` env + DB connection · `models/` Mongoose schemas · `middleware/` auth (JWT), upload (multer, in-memory), error handler
- `services/access.js` – single source of truth for authorization (`requireAccess(docId, user, minRole)`)
- `services/importer.js` – file validation + TXT/Markdown → TipTap JSON conversion
- `validators/` zod schemas · `controllers/` thin handlers · `routes/` wiring (static paths declared before `/:id`)
- `app.js` (no listen, used by Supertest) vs `server.js` (connect + listen)

## Database
**users** `{ name, email (unique, lowercase), passwordHash (select:false), timestamps }`
**documents** `{ title, content (TipTap JSON, Mixed), owner → users, timestamps }` — index `{owner:1, updatedAt:-1}` (My documents list)
**documentshares** `{ document → documents, owner → users, sharedWith → users, permission: editor|viewer, timestamps }`
- unique `{document:1, sharedWith:1}` → prevents duplicate shares *and* serves the access check and "who has access" listing
- `{sharedWith:1, updatedAt:-1}` → "Shared with me"

Relationships: user 1—* documents; document 1—* shares; share *—1 recipient user. Share has no separate "revoked" flag: revoking deletes the row, so a unique index is enough ("no duplicate *active* shares"). Deleting a document deletes its shares. List endpoints exclude `content` (`select('-content')`) to keep payloads small. Rich text is stored as ProseMirror/TipTap JSON, so marks, headings, lists and font sizes survive exactly.

## Authentication
`POST /auth/register|login` → bcrypt (cost 10) verify → JWT `{sub: userId}` (7d). `authenticate` middleware verifies the token and loads the user on every request (so deleted accounts stop working). Login returns an identical message for unknown email/wrong password.

## Authorization & sharing flow
`requireAccess` loads the document, determines role = owner | editor | viewer (owner field, else a share lookup) and compares against the minimum role for the endpoint:
| Action | Min role |
|---|---|
| GET document, list collaborators | viewer |
| PATCH (title/content) | editor |
| DELETE, create/update/revoke shares | owner |
No access at all → `404` (indistinguishable from nonexistent, so IDs can't be probed); insufficient role → `403`. Sharing validates the email, requires an existing user (404), rejects self-share (400) and duplicates (409; unique index is the backstop).

## File import flow
Client pre-checks extension/size → `POST /documents/import` (multipart, memory storage, 1 MB cap) → server checks extension, MIME allow-list (browsers report `.md` inconsistently, so `''`/octet-stream are tolerated), non-empty, no NUL bytes (binary), strict UTF-8 → `.txt`: blank-line paragraphs + hard breaks; `.md`: `marked` lexer → TipTap JSON (headings capped at H3) → new document owned by caller; title from filename. Files are never written to disk.

## Autosave flow (`pages/Editor.jsx`)
TipTap `onUpdate` → store latest JSON in a ref → status "Unsaved" → 1.2 s debounce → `save()`:
- diffs against the last-saved snapshot and sends only changed fields; **no request if nothing changed**
- single in-flight request; edits during a save set a flag and trigger one follow-up save (no overlapping/out-of-order writes)
- failure → "Save failed · Retry"; network errors auto-retry after 8 s; content stays in the editor
- `beforeunload` warns when unsaved/failed; `pagehide` sends a `keepalive` PATCH; in-app navigation flushes on unmount; Ctrl+S saves immediately
- viewers get a read-only editor (`editable:false`), no toolbar, no saves

## Key decisions & trade-offs
- **TipTap JSON over HTML/Markdown** – lossless round-trip and schema-safe (no stored HTML → no XSS from content).
- **Server returns 404 for inaccessible docs** – avoids existence leaks at the cost of slightly less specific errors.
- **bcryptjs instead of native bcrypt** – pure JS, no native build step on Windows; slower but irrelevant at this scale.
- **Last-write-wins** instead of CRDT/OT – real-time collaboration was out of scope; documented limitation.
- **Tests use mongodb-memory-server** – isolated from Atlas, so destructive cleanup can't hit real data.
- **Dashboard "Recent" merges two small queries client-side** – simple; would become one aggregation if lists grew large.

## Security
bcrypt hashes (never returned), JWT secret from env, zod validation on all bodies, helmet, CORS allow-list from env, file validation + size cap, generic auth errors, server-side authorization on every document route, 500s return a generic message (details only in server log). Not done: rate limiting, httpOnly cookies, CSRF-not-applicable (bearer token), account lockout.

## Future improvements
Real-time collaboration (Yjs + websocket), version history, `.docx` import, PDF/Markdown export, comments, link sharing, rate limiting, full-text search, optimistic-concurrency (`updatedAt` precondition) to warn about overwrites.
