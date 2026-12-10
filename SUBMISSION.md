# Submission checklist (DEVELOPMENT PHASE — external steps NOT done)

| Deliverable | Status |
|---|---|
| Source code (frontend/, backend/) | ✅ local |
| README.md / ARCHITECTURE.md / AI_WORKFLOW.md | ✅ |
| Automated tests | ✅ backend 18/18, frontend 12/12 passing (see below) |
| Live product URL | ⏳ `<PLACEHOLDER — deploy pending>` |
| Walkthrough video URL | ⏳ `<PLACEHOLDER — not recorded>` |
| Screenshots | ⏳ not captured |
| Google Drive folder link | ⏳ `<PLACEHOLDER>` |
| Demo credentials | aman.demo@example.com / sarah.demo@example.com — password in README |

## Verification summary
**Automated tests (re-runnable with `npm test`):**
| Suite | Result | Covers |
|---|---|---|
| Backend (Vitest + Supertest, in-memory MongoDB) | **18/18 pass** | auth (5), documents CRUD + persistence (2), sharing / permissions / revocation (6), file import (5) |
| Frontend (Vitest + React Testing Library) | **12/12 pass** | DocCard (3), Login form (2), API-URL configuration (4), Editor Back-button / save-failure handling (3) |
| Production builds (`vite build`) | pass | with and without `VITE_API_URL` |

**Browser verification (manual / scripted Playwright runs in Edge — *not* part of `npm test`, script is not in the repo):**
- Full feature run against the local stack and Atlas: login errors, create / rename, formatting persisting across refresh, TXT / MD import, rejected PDF and empty file, sharing as Viewer (read-only UI, direct API write → 403), upgrade to Editor, owner sees Editor's edit, revoke → recipient loses access.
- Production-build run against an isolated in-memory backend (cross-origin): missing-`VITE_API_URL` error screen, all API calls go to the configured backend, save failure keeps the user on the page with their text, Retry, Back, delete-confirmation dialog (Cancel keeps / confirm deletes), viewer Back.
- Note: the delete-confirmation UI was *not* actually exercised in the first browser run (its cleanup step silently did nothing); it was verified in the later production-build run.

**Not verified yet:** deployed (Render / Netlify) behaviour, real cross-origin traffic between the two hosts, mobile layout, browsers other than Edge.

## Feature completion
| Feature | Status | Verified by | Known issues |
|---|---|---|---|
| Register / login / protected routes | Done | automated + browser | JWT in localStorage |
| Create / rename / list docs | Done | automated + browser | — |
| Delete with confirmation | Done | automated (API) + browser (dialog) | — |
| Rich text (B/I/U, H1–H3, size, lists, undo/redo) | Done | browser (reload keeps formatting) | no alignment / colors |
| Autosave + indicators + manual save | Done | browser | last-write-wins; no autosave unit test |
| Save-failure handling (Back keeps unsaved text, Retry, confirmed discard) | Done | automated (3 tests) + browser | — |
| TXT / MD import | Done | automated + browser | `.docx` not implemented |
| Sharing editor / viewer, revoke, owner shown | Done | automated + browser | — |
| Backend authorization | Done | automated + direct 403 check | — |
| Persistence on Atlas | Done | restart check (manual) | — |
| Production API-URL misconfiguration guard | Done | automated + browser | — |
| Deployment / video / screenshots / Drive | **Not done** | — | pending |
