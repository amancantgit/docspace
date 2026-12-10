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
5. Markdown headings deeper than H3 are clamped to H3 because the editor only supports H1–H3 (schema-valid content decision).

## Verification (what was actually run)
- Backend: 18 Supertest tests (auth, CRUD + persistence, sharing/permissions/revocation, import) against in-memory MongoDB — pass.
- Frontend: 5 React Testing Library tests; production build succeeds.
- Live stack on Atlas: connection verified, seed run, backend restarted and data re-read.
- Browser E2E (Playwright/Edge): login failure, create/rename, all formatting, autosave → refresh persistence, MD/TXT import, rejected PDF/empty files, share → viewer read-only UI + 403 on direct API write → upgrade to editor → editor edit visible to owner → revoke → recipient loses access → delete with confirmation.
- Not verified: deployment (intentionally out of this phase), other browsers, mobile devices (layout is responsive but only checked at desktop size).

*Add your own notes here on decisions you made or suggestions you rejected while reviewing — this file should reflect your judgment, not just the log above.*
