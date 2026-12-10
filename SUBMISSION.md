# Submission checklist (DEVELOPMENT PHASE — external steps NOT done)

| Deliverable | Status |
|---|---|
| Source code (frontend/, backend/) | ✅ local |
| README.md / ARCHITECTURE.md / AI_WORKFLOW.md | ✅ |
| Automated tests | ✅ backend 18, frontend 5 |
| Live product URL | ⏳ `<PLACEHOLDER — deploy pending>` |
| Walkthrough video URL | ⏳ `<PLACEHOLDER — not recorded>` |
| Screenshots | ⏳ not captured |
| Google Drive folder link | ⏳ `<PLACEHOLDER>` |
| Demo credentials | aman.demo@example.com / sarah.demo@example.com — password in README |

## Feature completion
| Feature | Status | Verified by | Known issues |
|---|---|---|---|
| Register / login / protected routes | Done | tests + browser | JWT in localStorage |
| Create / rename / delete (confirm) / list docs | Done | tests + browser | — |
| Rich text (B/I/U, H1–H3, size, lists, undo/redo) | Done | browser (reload keeps formatting) | no alignment/colors |
| Autosave + indicators + manual save | Done | browser | last-write-wins |
| TXT / MD import | Done | tests + browser | `.docx` not implemented |
| Sharing editor/viewer, revoke, owner shown | Done | tests + browser | — |
| Backend authorization | Done | tests + direct 403 check | — |
| Persistence on Atlas | Done | restart check | — |
| Deployment / video / Drive | **Not done** (out of scope this phase) | — | — |
