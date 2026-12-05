# Priyavart frontend handoff

Frontend snapshot `e97acda` and Shiva's `ebe91df` were combined in merge commit `dcd4636`, which the user authorized pushing to the existing public `origin/main`. The follow-up Playground changes are recorded in Git history; use `git status` and `git log` for the current branch and publication status. No deployment was performed or verified; a push to main could trigger an independently configured automatic deployment. The frontend is **not integrated** with Shiva's backend. Paths and contracts below differ from Shiva's proposal and require joint reconciliation.

| Task | Status | Frontend changes | API / remaining acceptance |
|---|---|---|---|
| FE-01 | Implemented locally; integration pending | `src/app/page.tsx`, `src/components/insurai/Workspace.tsx`, `src/lib/insurai-client/api.ts` | Five-route workspace, timeout/cancel/error adapter, idempotency keys; no new dependencies. Fixture switch only in development. |
| FE-02 | Frontend follow-up in progress; live acceptance blocked | `src/app/playground/page.tsx`, `src/app/playground/run.ts`, `src/app/playground/run.test.ts`, `src/components/insurai/Answer.tsx` | Retain original request context and retry keys when the form changes; fixed examples carry their actual request and label, cancellation warns of possible server completion, and differing model names are flagged. `/api/insurai/chat`, `/search` remain proposed; verify actual model/config, operator authorization, sources, session behavior and contracts jointly. |
| FE-03 | Browser fallback implemented; microphone/live verification blocked | `src/app/voice/page.tsx` | VOICE via `/chat`, browser recognition/TTS; speaks only approved `response`, rejects candidate in VOICE payload. No Vapi SDK, full-duplex call, actual mic test or provider delivery confirmation. |
| FE-04 | Implemented locally; live acceptance blocked | `src/app/radar/page.tsx` | `/dashboard`, `/incidents`, `/incidents/:id`: origin filters, polling, pagination, evidence detail. Check actual aggregation, access, backend data, and status semantics. Mode and latency aggregates unavailable in current dashboard contract. |
| FE-05 | Claim UI implemented locally; risk/quote deferred | `src/app/insurance/page.tsx` | Incident detail, `/claims`, `/claims/:id/assess`; no frontend arithmetic. Historical fixture is not presented as live. Verify delivered/incomplete/denied scenarios and server idempotency. No new risk/quote contract. |
| FE-06 | Viewer implemented locally; measured results blocked | `src/app/evaluations/page.tsx` | `/evaluations/run`, `/evaluations/:id`; requires real case/run IDs from Shiva and backend metrics. No benchmark invented; refresh manually. |
| FE-07 | Incomplete | Local production pages and legacy API smoke only | Full browser/deployed end-to-end, real provider/DB, microphone, mobile, demo rehearsals, backup recording, partner review and release remain outstanding. |

## Verification

Latest FE-02 follow-up on `feature/priyavart-experience`, in an isolated copy with merged dependencies:

- `npx tsx --test src/app/playground/run.test.ts src/lib/insurai-client/api.test.ts src/contracts/fixtures/contracts.test.ts`: 9 passed, including four new request-building / mocked-fetch tests. These do not test rendered UI or a real backend.
- `npx eslint src/app/playground src/components/insurai src/lib/insurai-client`: passed.
- `npm test`: 16 legacy/provider tests passed; provider transport is mocked.
- `npm run build` and `npx tsc --noEmit --incremental false` after build: passed.
- `INSURAI_TEST_TEMP_DIR=<approved temp> node scripts/test-legacy-journey.mjs` after build: passed (synthetic API regression, not browser E2E).
- A production Playground page snapshot loaded, but browser click failed with `DOM.getNodeForLocation: No node found at given location`; interactive, mobile and live end-to-end tests are still outstanding.

Earlier frontend checks:

- `npm test`: 11 legacy engine tests passed.
- `npx tsx --test src/lib/insurai-client/api.test.ts src/contracts/fixtures/contracts.test.ts`: 5 passed. Mock fetch tests exercise contract failure behavior, idempotency and voice candidate rejection; no backend tested.
- `npx tsc --noEmit --incremental false`: passed.
- `npx eslint src/app/playground src/app/voice src/app/radar src/app/insurance src/app/evaluations src/app/page.tsx src/components/insurai src/lib/insurai-client`: passed.
- `npm run lint`: failed on the same 3 pre-existing legacy UI errors and 2 warnings documented in `docs/ARCHITECTURE.md`.
- `npm run build`: passed in isolated copy with current frontend; `INSURAI_TEST_TEMP_DIR=... node scripts/test-legacy-journey.mjs` passed against that build. This is API-level regression, not browser E2E.
- Browser snapshots of isolated production pages showed playground, voice, radar, insurance, evaluations; radar showed honest 404 backend-unavailable error, and insurance deep-link populated the incident ID. Pointer/keyboard interaction tools failed to target the browser viewport; no full interactive or mobile browser test was completed.

## Integration handoff

- `docs/integration-proposals/priyavart/API_CONTRACTS.md` and `src/contracts/` describe the frontend's proposed namespaced shape; Shiva's proposal differs. See `docs/API_CONTRACTS.md` for reconciliation. JSON responses, same-origin auth, errors and `Idempotency-Key` must match. Frontend checks the interaction envelope, including no `candidateResponse` on VOICE, but server must validate inputs and enforce authorization, protection, policy and evidence itself.
- Radar requests `origin=LIVE` by default; accepts a `nextCursor`. UI stops polling when loading further pages, and refresh restarts pagination. The service must enforce origin filtering and deduplication.
- Every displayed result must come from backend data; no silent fixture fallback. Comparison and fault-injection controls require server-enforced operator access. Blocked or confirmed undelivered events cannot initiate claims; unconfirmed delivery must remain pending, and a recommendation requires confirmed delivery and server-side evidence checks.
- Need Shiva's seed case UUIDs/run ID, historical delivered incident ID, provider/auth setup, deployed endpoints and payload examples. Resolve discrepancies by joint agreement before changing shared contracts.
- The existing remote was confirmed public when `dcd4636` was pushed at the user's request. Private repository/access, Render's connected source and auto-deploy behavior, runtime model and database remain unverified. Confirm the team destination and obtain authorization before future publishing.
