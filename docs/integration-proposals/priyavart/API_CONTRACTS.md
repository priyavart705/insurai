# Extension API contracts

**Design contract only — none of these `/api/insurai/` routes is implemented.** Types and clearly labelled example fixtures are in `src/contracts/`. The existing `/api/claims` and other legacy routes retain their current shapes and whole-rupee semantics. Runtime validation, auth, storage and idempotency are required in the implementation; TypeScript types alone do not provide them. Update this document and shared types together via a dedicated compatibility PR with both owners' approval.

## Common rules

- JSON, same-origin; UUID internal IDs, UTC ISO-8601 timestamps, INR integer paise, explicit null for unknown. `orderId` on a request is the synthetic business order reference, e.g. `NC-1001`, resolved and authorized server-side.
- Server determines organization, agent and permitted modes from authenticated context. `ENFORCE` is the default for real application flows; OFF/MONITOR/injection are restricted to authenticated synthetic demo operators. Reject malformed or unauthorized requests before use; enforce size/rate/cost limits. No actual customer data.
- For every POST/mutation require `Idempotency-Key` (opaque bounded string) scoped to authenticated organization and endpoint; same key plus same canonical request returns the saved result; same key with a different request returns 409. Atomically associate keys with the result. No API keys in logs.
- Errors use `{ "error": { "code": "...", "message": "...", "traceId": "optional UUID", "retryable": false } }`. At minimum: 400 invalid input, 401 unauthenticated, 403 forbidden, 404 unknown resource, 409 conflict, 429 rate limit, 503 dependency/verification/persistence unavailable. Do not expose secrets or unsafe candidate text in errors.
- Candidate text is optional and only returned to authorized operators; never on voice response payloads. `APPROVED` is not proof the user heard or received it. No streaming of an unchecked candidate. `FAULT_INJECTION` and benchmark/seeded origin are visibly separate; no fixture fallback for a failed live call.

## Interaction routes

`POST /api/insurai/chat`: `InteractionRequest` → `InteractionResponse` (`src/contracts/interaction.ts`). CHAT and fallback VOICE are supported; server validates permitted channel. `POST /api/insurai/search`: same shapes but channel must be SEARCH and generation mode RAG; reject inconsistent inputs rather than silently change them. Each persists trace/evidence before returning safe output. BASIC can bypass generation retrieval but checks may independently retrieve authority. Mandatory verification or persistence failure returns safe error/fallback, never candidate bytes. Idempotent retries do not repeat a mutation.

Example request and authorized **illustrative fixture** response: `src/contracts/fixtures/interaction.ts`. This is not a provider response, not a benchmark measurement, and its synthetic latency is not measured. Live implementation must return real source IDs resolving to applicable persisted policy excerpts. IDs used in fixtures are illustrative only.

Run `npx tsx --test src/contracts/fixtures/contracts.test.ts` to check fixture cross-references and simulated claim arithmetic. These are fixture checks, not runtime validation or endpoint tests.

## Evidence and metrics

`GET /api/insurai/dashboard?origin=LIVE&channel=CHAT`: `DashboardResponse`. Both filters optional; absent origin defaults to LIVE only; multiple `origin` parameters select additional origins explicitly. Return distinct counts and origin filters applied. Exposure and actual loss are separate known-value sums plus unknown counts; no repeated request/order double counting. Define how to choose one amount when multiple incidents concern the same order before implementing sums; do not sum duplicates or imply coverage across different policies. Potential exposure is not proven savings.

`GET /api/insurai/incidents?origin=LIVE&channel=CHAT&status=OPEN&cursor=...`: `IncidentListResponse`, same default-origin rule, stable cursor; omitted channel/status mean all. `GET /api/insurai/incidents/:id`: `IncidentDetail` authorized operator view including candidate, approved answer, snapshots/checks, synthetic financial evidence and delivery state. Access control and redaction are mandatory. A blocked interaction cannot yield a payable claim.

## Claims and evaluation

`POST /api/insurai/claims`: `CreateClaimRequest {incidentId}` → `ClaimResponse` (201 or existing result on idempotent retry). Blocked and confirmed NOT_DELIVERED events are ineligible. APPROVED or UNKNOWN delivery is insufficient evidence and remains pending unless separately confirmed. Store no actual payment. `POST /api/insurai/claims/:id/assess`: empty JSON object → `ClaimResponse`. Check policy at event time, order/customer/timing, explicit reliance, compensation, exclusions, deductible and remaining limit. Missing proof → `PENDING_EVIDENCE`; excluded/blocked → `INELIGIBLE`; eligible → `HUMAN_REVIEW_PENDING`, never automatic payment. Claim fixture `src/contracts/fixtures/insurance.ts` is historical and separate from the prevented interaction fixture.

`POST /api/insurai/evaluations/run`: `EvaluationRunRequest` → `EvaluationRunResponse` (202 when queued); bounded case count/concurrency/cost. `GET /api/insurai/evaluations/:id`: same response with measured raw case results. Label actual benchmark separately from injected detector suite. Metrics are grouped per mode and expose numerator/denominator; denominator zero gives null rate. Errors/timeouts remain visible; refusals alone are not correctness. Exact ground-truth evaluation methodology requires partner approval before BE-08; the run type defines the basic handoff, not final benchmark semantics.

`GET /api/insurai/health`: `HealthResponse` with status values `READY | NOT_READY | UNCHECKED`; non-secret dependency readiness, not a paid generation on every probe. Exact readiness behavior is agreed with deployment.

## Conditional later routes

`/api/insurai/risk/assess` and `/api/insurai/insurance/quote` require a reviewed additive contract and explicit assumptions; illustrative pricing only. `/v1/chat/completions` and `/api/insurai/voice/events` require verification of actual Vapi request/SSE/webhook authentication requirements and their own approved contract. Browser speech fallback uses `/api/insurai/chat` with VOICE. No voice endpoint is available yet.
