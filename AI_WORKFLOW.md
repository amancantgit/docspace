# AI Workflow

## Tools used
- **Claude Code** (Claude Sonnet 5.5) — the only AI tool used to build this version of the project: planning, scaffolding, implementation, tests, debugging and docs.
- *(Add any other tools you personally used, e.g. ChatGPT — only if actually used.)*

## Where AI accelerated work
- Breaking the assessment brief into a backend → frontend → verification sequence.
- Producing the Mongoose models/indexes, Express modules, zod validators, TipTap editor wiring, Tailwind UI, and the Supertest/Vitest suites in one pass.
- Writing a headless-browser (Playwright + Edge) script that exercises the whole assessment flow against the running app.

## AI output that was changed during the work (real examples from this session)
1. **bcrypt → bcryptjs.** The brief lists `bcrypt`; I chose `bcryptjs` to avoid a native compile step on this Windows machine. Documented as a deviation.
2. **Autosave bug caught in review.** The first draft of the editor's lifecycle `useEffect` depended on `status`; its cleanup flushes pending edits, so every status change would have triggered an immediate save and defeated the debounce. Fixed by tracking failure in a ref and removing `status` from the dependency array.
3. **Test tooling fixes.** First backend test run failed because Vitest 5 can't be `require()`d from CommonJS test files; the test files were switched to ESM imports. Several E2E-script failures were script mistakes (ambiguous "Share" button selectors, a cleared email field before the duplicate-share attempt), not app bugs — fixed in the script rather than the app.
4. **Mongoose deprecation** (`new: true`) surfaced by the test run and replaced with `returnDocument: 'after'`.
5. **E2E cleanup silently did nothing.** The first browser script printed "delete with confirmation (cleanup)" without deleting anything, because its loop checked the dashboard before the list had loaded. I (the AI) initially reported the test data as cleaned up; a later audit of the live database showed leftover documents, and the earlier claim that the delete UI was browser-verified was wrong. It was corrected and the delete dialog was verified properly in a later run. The leftover documents are still in the database and have not been removed.
6. **Audit found a data-loss path.** The Back button navigated away even when the save had failed. Fixed so the user stays on the page with their text, sees an error with Retry, and can only leave via an explicit "Leave without saving" confirmation (added at the user's request); discarding also skips the background flush.
7. **Silent production misconfiguration.** The frontend fell back to `/api` when `VITE_API_URL` was missing (it would have hit the static host). Production builds now show an explicit configuration error.
8. Markdown headings deeper than H3 are clamped to H3 because the editor only supports H1–H3 (schema-valid content decision).

## Verification (what was actually run)
**Automated tests** (`npm test` in each package; deterministic, in-memory MongoDB for the backend):
- Backend: **18/18 pass** — auth, document CRUD + persistence, sharing/permissions/revocation, file import.
- Frontend: **12/12 pass** — DocCard, Login form, API-URL configuration, Editor Back-button/save-failure behaviour (the new Editor tests were confirmed to fail against the pre-fix code).
- `vite build` passes, with and without `VITE_API_URL`; `npm audit --omit=dev` reports 0 vulnerabilities in both packages.

**Browser verification** (scripted Playwright in Edge; separate from the test suites, script not in the repo):
- Against the local stack + Atlas: login failure, create/rename, formatting persisting after refresh, MD/TXT import, rejected PDF/empty file, share → Viewer read-only UI + 403 on direct API write → Editor → owner sees edit → revoke → recipient loses access.
- Against a production build with an isolated backend (cross-origin): misconfiguration screen, all requests to the configured backend, save-failure + Back + Retry, delete dialog (Cancel / confirm), viewer Back.

**Manual:** Atlas connection, seed, backend restart + data re-read.

**Not verified:** deployed Render/Netlify behaviour, mobile layout, other browsers.

*Add your own notes here on decisions you made or suggestions you rejected while reviewing — this file should reflect your judgment, not just the log above.*
