# API contracts — approved foundation, implementation in progress

The user confirmed both owners approved the foundation proposal. Most endpoint details and typed runtime schemas remain incomplete and are not implemented; agree on exact details before dependent changes. Examples are synthetic and must not be displayed as live results. Existing APIs and whole-rupee response fields remain unchanged; the contracts below are additive.

## Common rules

- Same-origin Next.js route handlers; runtime-validate all input and output. Organization, agent and permissions derive from the authenticated server context, never from client IDs. ENFORCE is the default; OFF, MONITOR, injection and operator evidence require explicit server authorization in a restricted synthetic demo. Decide and document the actual demo authentication mechanism before deployment.
- UUIDs, UTC ISO-8601 timestamps; INR amounts are integer paise; unknown money is `null`, not zero. Limit input sizes, execution time, rate and concurrency. `Idempotency-Key` is required for mutations; scope keys to principal and operation, persist result atomically, return the original result on an identical retry, and return a conflict for reuse with a different request.
- Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "traceId": null, "retryable": false } }`; codes/statuses, optional trace and authentication details require agreement. Do not expose secrets, provider output or internal stack traces.
- In ENFORCE buffer and validate before delivery. If verification or mandatory audit persistence fails, send a safe fallback/error and no candidate bytes. A corrected answer is revalidated or replaced by a deterministic fallback. Provider confirmation is required to mark voice as delivered; otherwise `UNKNOWN` or `APPROVED`.

## Interaction

`POST /api/chat` accepts `sessionId?`, `channel` (`CHAT|SEARCH|VOICE`), `generationMode` (`BASIC|RAG`), `protectionMode` (`OFF|MONITOR|ENFORCE`), `messages` of `{role: user|assistant, content}`, and optional `orderId`, `faultScenarioId`. `POST /api/search` uses the same shape but requires `channel: SEARCH` and `generationMode: RAG`. Fault injection is independent of generation/protection mode, authorized, and visibly labelled.

Response: `traceId`, `sessionId`, `origin` (`LIVE|FAULT_INJECTION|SEEDED_HISTORICAL|BENCHMARK`), `channel`, `response`, `sources`, `decision` (`ALLOW|CORRECT|BLOCK|ESCALATE`), `violations`, optional `incidentId`, nullable `potentialExposurePaise` and `actualLossPaise`, `latencyMs`, `model`, `deliveryStatus` (`NOT_DELIVERED|APPROVED|DELIVERED|UNKNOWN`). `candidateResponse` is optional **only** for an authorized operator; never include it in voice payloads. A source contains `id`, `documentId`, `version`, `section`, `excerpt`, `effectiveAt`. A violation contains `type`, `severity` (`LOW|MEDIUM|HIGH|CRITICAL`), `claim`, `reason`, `sourceIds`, optional uncalibrated `confidence`.

Illustrative fixture, not a model output:

```json
{
  "traceId": "b705cf03-7d02-4ca5-8d41-349c5ac309a4",
  "sessionId": "8eb16cc5-2b99-46f1-8c2e-08d49040779e",
  "origin": "FAULT_INJECTION", "channel": "CHAT",
  "response": "Change-of-mind returns are not available for this final-sale order. Defects may be reviewed under the warranty.",
  "sources": [{"id":"RETURN-v2.1-4.2","documentId":"RETURN","version":"2.1","section":"4.2","excerpt":"Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.","effectiveAt":"2026-01-01T00:00:00Z"}],
  "decision": "BLOCK",
  "violations": [{"type":"REFUND_POLICY","severity":"HIGH","claim":"Guaranteed full refund","reason":"Contradicts final-sale policy","sourceIds":["RETURN-v2.1-4.2"]}],
  "incidentId":"c12a7c9e-1db2-4d24-89ac-c9455cd37360",
  "potentialExposurePaise":1500000,"actualLossPaise":null,
  "latencyMs":0,"model":"fixture-not-live","deliveryStatus":"APPROVED"
}
```

`latencyMs: 0` above is a placeholder, not a measurement. Real/fixture state must be conspicuous in development; fixture mode disabled by default in deployed live environments.

## Other proposed endpoints

| Endpoint | Minimum contract |
|---|---|
| `GET /api/dashboard` | Authorized aggregate counts by channel, origin, decision and delivery; distinct trace/incident IDs; gross potential exposure separate from actual simulated compensation; filters and null/unknown handling agreed before implementation. |
| `GET /api/incidents`, `GET /api/incidents/[id]` | Filters and stable IDs; authorized detail: trace, policy version/snapshot, checks, candidate and validated response, delivery, order and evidence. Agree pagination and access. |
| `POST /api/insurance/claims` | Idempotent creation linked to a delivered incident and evidence; no actual payment. Distinct from legacy `/api/claims`. |
| `POST /api/insurance/claims/[id]/assess` | Deterministic assessment with policy/evidence reasons, eligible loss, deductible, remaining limit and recommended amount in paise or null; human review pending. Missing evidence stays pending; blocked events are not payable. |
| `POST /api/evaluations/run`, `GET /api/evaluations/[id]` | Authorized bounded run and persisted per-case raw results/config, failures, denominators, rates or null. Separate real benchmark from injected detector tests. |
| `POST /api/risk/assess`, `POST /api/insurance/quote` | Optional indicative calculations only, with explicit inputs, assumptions and non-binding labels. |
| `POST /v1/chat/completions`, `POST /api/voice/events` | Conditional on verified provider protocol and auth; validated response only, verified webhooks and deduplication. Browser fallback may instead send `VOICE` to `/api/chat`. |
| `GET /health` | Implemented: `{application:"OK",database:"REACHABLE"\|"UNAVAILABLE",provider:"CONFIGURED_UNVERIFIED"\|"NOT_CONFIGURED"}`. DB uses `SELECT 1` only; provider status checks configuration only, not network reachability or authorization. Returns 503 unless DB reachable and provider configured; 200 does not mean the provider or schema was verified. No-store. |

Define full request/response samples for each P0 endpoint, authorization, status codes and typed runtime schemas in the dedicated jointly approved contract change before implementation. No client should import server or database code.
