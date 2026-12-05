# Priyavart frontend handoff

Local working tree on `main`; no commit, PR, push or deployment. The feature is **not integrated** with Shiva's backend. Paths and contracts below must be compared with Shiva's actual branch before combining. This is frontend implementation against the proposed shared contracts, not proof either owner has reviewed or implemented those contracts.

| Task | Status | Frontend changes | API / remaining acceptance |
|---|---|---|---|
| FE-01 | Implemented locally; integration pending | `src/app/page.tsx`, `src/components/insurai/Workspace.tsx`, `src/lib/insurai-client/api.ts` | Five-route workspace, timeout/cancel/error adapter, idempotency keys; no new dependencies. Fixture switch only in development. |
| FE-02 | Implemented locally; live acceptance blocked | `src/app/playground/page.tsx`, `src/components/insurai/Answer.tsx` | `/api/insurai/chat`, `/search`: protected mode, comparison, explicit injection, citations, partial errors and retry. Verify actual model, operator authorization, sources, session behavior and matching contracts jointly. |
| FE-03 | Browser fallback implemented; microphone/live verification blocked | `src/app/voice/page.tsx` | VOICE via `/chat`, browser recognition/TTS; speaks only approved `response`, rejects candidate in VOICE payload. No Vapi SDK, full-duplex call, actual mic test or provider delivery confirmation. |
| FE-04 | Implemented locally; live acceptance blocked | `src/app/radar/page.tsx` | `/dashboard`, `/incidents`, `/incidents/:id`: origin filters, polling, pagination, evidence detail. Check actual aggregation, access, backend data, and status semantics. Mode and latency aggregates unavailable in current dashboard contract. |
| FE-05 | Claim UI implemented locally; risk/quote deferred | `src/app/insurance/page.tsx` | Incident detail, `/claims`, `/claims/:id/assess`; no frontend arithmetic. Historical fixture is not presented as live. Verify delivered/incomplete/denied scenarios and server idempotency. No new risk/quote contract. |
| FE-06 | Viewer implemented locally; measured results blocked | `src/app/evaluations/page.tsx` | `/evaluations/run`, `/evaluations/:id`; requires real case/run IDs from Shiva and backend metrics. No benchmark invented; refresh manually. |
| FE-07 | Incomplete | Local production pages and legacy API smoke only | Full browser/deployed end-to-end, real provider/DB, microphone, mobile, demo rehearsals, backup recording, partner review and release remain outstanding. |

## Verification

- `npm test`: 11 legacy engine tests passed.
- `npx tsx --test src/lib/insurai-client/api.test.ts src/contracts/fixtures/contracts.test.ts`: 5 passed. Mock fetch tests exercise contract failure behavior, idempotency and voice candidate rejection; no backend tested.
- `npx tsc --noEmit --incremental false`: passed.
- `npx eslint src/app/playground src/app/voice src/app/radar src/app/insurance src/app/evaluations src/app/page.tsx src/components/insurai src/lib/insurai-client`: passed.
- `npm run lint`: failed on the same 3 pre-existing legacy UI errors and 2 warnings documented in `docs/ARCHITECTURE.md`.
- `npm run build`: passed in isolated copy with current frontend; `INSURAI_TEST_TEMP_DIR=... node scripts/test-legacy-journey.mjs` passed against that build. This is API-level regression, not browser E2E.
- Browser snapshots of isolated production pages showed playground, voice, radar, insurance, evaluations; radar showed honest 404 backend-unavailable error, and insurance deep-link populated the incident ID. Pointer/keyboard interaction tools failed to target the browser viewport; no full interactive or mobile browser test was completed.

## Integration handoff

- `docs/API_CONTRACTS.md` and `src/contracts/` describe the proposed namespaced shape. JSON responses, same-origin auth, errors and `Idempotency-Key` must match. Frontend checks the interaction envelope, including no `candidateResponse` on VOICE, but server must validate inputs and enforce authorization, protection, policy and evidence itself.
- Radar requests `origin=LIVE` by default; accepts a `nextCursor`. UI stops polling when loading further pages, and refresh restarts pagination. The service must enforce origin filtering and deduplication.
- Every displayed result must come from backend data; no silent fixture fallback. Comparison and fault-injection controls require server-enforced operator access. Blocked or confirmed undelivered events cannot initiate claims; unconfirmed delivery must remain pending, and a recommendation requires confirmed delivery and server-side evidence checks.
- Need Shiva's seed case UUIDs/run ID, historical delivered incident ID, provider/auth setup, deployed endpoints and payload examples. Resolve discrepancies by joint agreement before changing shared contracts.
- Private repository/access, Render, runtime model and database remain unverified. Root foundation/contract files are uncommitted local work; no backend code or migrations were modified. Existing `main` is not a feature branch; agree an approved private destination and Git handoff before publishing.
