# Local chat/search integration draft — review pending

On 6 December 2026 Priyavart approved using `/api/insurai/...` as the **proposed direction**, and local-only development first. This draft is not joint sign-off: Shiva's review, detailed security decisions and runtime validation are still required. No route described here has been implemented. The previous independent proposals remain unchanged. Existing Puma endpoints, including `/api/claims`, retain their behavior and whole-rupee semantics.

## Proposed first interaction boundary

| Purpose | Proposed path | Compatibility |
|---|---|---|
| Chat / browser-voice fallback | `POST /api/insurai/chat` | Matches the frontend client's existing `/chat` path; accepts `CHAT` or `VOICE`. |
| Search | `POST /api/insurai/search` | Matches existing `/search`; requires channel `SEARCH` and generation mode `RAG`. |

Use `src/contracts/interaction.ts` and `integration-proposals/priyavart/API_CONTRACTS.md` as the current draft request and response shapes, not as runtime validation. `orderId` is a synthetic order reference such as `NC-1001`, not a database UUID. Sources refer to organization-scoped persisted chunks, including version, section, excerpt and effective date. Unknown financial amounts are `null`; extension amounts are integer INR paise. Do not expose candidate text in voice responses. Existing examples under `src/contracts/fixtures/` are illustrative fixtures, not real outputs or evidence that these routes exist.

The server must derive organization, agent, operator privilege and permitted modes from verified authorization; never rely on a request body or the fact that a request is local as proof of identity. A local development mechanism is still to be designed and tested; bind locally and do not expose externally. Restrict `OFF`, `MONITOR`, fault injection and candidate viewing to explicitly authorized synthetic demo operators. Default real application flows to `ENFORCE`. Validate inputs and reject invalid combinations rather than silently changing channel, mode or origin.

Require `Idempotency-Key` for POST requests. Persist and scope the key to the authenticated principal/organization and operation, binding it to the canonical request: identical retry returns the saved outcome; different payload with the same key returns 409. The exact behavior for concurrent in-flight requests, retries after uncertain provider calls, cancellation, expiry and errors needs a reviewed design before implementation. Do not promise exactly-once provider execution.

For `ENFORCE`, buffer candidate output, check applicable evidence and guardrails, and persist the required trace before returning a safe answer. If verification or mandatory persistence fails, do not return candidate bytes; return a safe error or deterministic fallback. A corrected answer must be rechecked or be a deterministic safe fallback. Provider configuration or a health status is not evidence of successful connectivity. An approved answer is not proof that a customer received or heard it. Clearly identify injected, historical and benchmark origins; never substitute fixtures for live failures.

Proposed error envelope is `{ "error": { "code": "...", "message": "...", "traceId": "optional UUID", "retryable": false } }`. Statuses and exact codes, auth/session mechanism, request size bounds, provider configuration, source applicability, audit failure handling, delivery semantics and concurrency need agreement before implementation. See `docs/API_CONTRACTS.md` for the outstanding reconciliation.

## Later routes — direction only

The frontend also proposes `/api/insurai/dashboard`, `/incidents`, `/claims`, and `/evaluations`; these need their own complete reviewed schemas and authorization. Do not change legacy `/api/claims`. `/health` is already implemented separately and is not identical to the frontend's proposed `/api/insurai/health`. Vapi-specific routes require a separate protocol and security review.

## Acceptance / remaining gates

- [ ] Joint review of paths, error model, schemas and compatibility; assign a writer for shared contracts.
- [ ] Define and test local authentication/authorization, synthetic-only restrictions and rate/cost controls.
- [ ] Implement durable idempotency, trace/evidence and safe behavior for provider, verification and database failures.
- [ ] Test the actual configured provider, database, frontend integration and legacy journey; no live results are currently available.
