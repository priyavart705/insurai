# Local completed-result lookup — proposal, review required

**Status: design only, not implemented or approved.** Scope is the loopback-only synthetic Playground, not the shared API or production security. This proposal does not authorize backend, schema, contract, deployment or legacy Puma changes. It needs an assigned backend writer and independent security/contract review; no replacement reviewer has yet been identified. It does not define a pending-reservation resolution or release workflow.

## Why

Today `POST /api/insurai/local/request-status` validates the original request and returns only a status. The internal `recoverRequest` performs a scoped read and can return a stored response, but the listener intentionally discards it. To retrieve a completed answer, the local UI currently checks status twice, asks for acknowledgement and then calls the interaction endpoint with the original key. The second check and that call are not atomic: if the reservation is no longer present, the interaction endpoint can reserve again and start a potentially billable provider call. The checks are risk reduction, not a read-only result operation or an exactly-once guarantee.

## Proposed boundary

Introduce a **separate** local-only `POST /api/insurai/local/request-result` rather than changing the existing status shape. This path and all shapes below are suggestions for review, not an agreed contract. The only side effect should be bounded, non-content operational accounting such as the existing in-process request limiter; the operation must not write a reservation, trace, incident, event or other business data, change existing rows, invoke the protected interaction engine, or invoke the model. Repeating a lookup must remain read-only. A client must never fall back to chat/search if this route is absent, times out or fails.

Use the original synthetic request body and `Idempotency-Key`, not a client-supplied principal, arbitrary database ID or hash. Require the existing real loopback socket, exact host/origin, session cookie, CSRF and fetch-site checks; bounded JSON and deadlines; rate/concurrency limits; no-store response; and generic non-reflective errors. Authenticate before reading the body or querying. Validate at least as strictly as the current status endpoint: CHAT or SEARCH, protected RAG, no session ID, one of the four synthetic question/order pairs and the permitted controlled-fault combination only. The current server allowlist normalizes case and whitespace; the current Playground marker accepts only the exact displayed strings. Do not confuse this allowlist normalization with reservation hashing: the existing canonical request preserves message content, so even a normalized allowlist match can have a different hash. Derive the operation from the validated channel. Recompute the canonical hash server-side with the same canonicalization as the original reservation. Do not accept credentials, identities or ownership claims from the body.

Query the primary store for `(organization_id, agent_id, operation, idempotency_key)` from the authenticated principal and compare the canonical hash. The existing `recoverRequest` SQL is a useful starting point, but its `response` type and shallow object check **are not a safe HTTP output validator**. A single read returns an observation and the completed row together; no separate status-to-interaction call is needed. Prefer a read-only DB transaction/role or other enforcement appropriate to the reviewed implementation, and prove the reachable code path cannot reserve or call the provider. Do not claim that a read locks other tabs, resolves an in-flight operation or provides durable availability.

## Proposed outcomes

For a validated, authorized lookup, return HTTP 200 with exactly one of these envelopes:

| Condition in the scoped read | Proposed body | Client behavior |
|---|---|---|
| No row | `{ "status": "NOT_FOUND" }` | Retain marker; no new key or retry. A request may still be in flight. |
| Hash differs | `{ "status": "CONFLICT" }` | Retain marker; investigate. No response fields. |
| Matching row pending | `{ "status": "PENDING" }` | Retain marker; investigate. No response fields or automatic reissue. |
| Matching row completed, output passes server projection | `{ "status": "COMPLETED", "response": <safe local interaction projection> }` | Validate against the original request on the client; release the matching marker only after validation. |

Unauthenticated, malformed or unsupported requests get a generic denial. Storage unavailable, malformed stored data, uncertain schema/version or failed output validation get a sanitized failure with **no stored response bytes**, not a fabricated result. Exact error codes and status mapping need review. A denial, failure, invalid envelope, cancellation, timeout or changed/missing marker leaves the outcome uncertain and blocks new local requests. A result read is not proof of customer delivery: preserve `APPROVED` semantics, not `DELIVERED`.

## Server output is a security boundary

Never serialize `recoverRequest`'s saved object directly. Before any browser response, independently validate and construct a narrow allowlisted server-side projection for the original synthetic case and channel. Check every required field, exact fixed answer and pinned source/version/excerpt, supported origin/fault/decision/delivery state, violation/incident consistency, bounded identifiers and numeric fields; reject unknown, extra, malformed, candidate-bearing or inconsistent fields. Construct trusted constant answer, source, violation descriptions and fault labels rather than copying free-form text. Do not send the stored model identifier: it is free-form and could contain candidate text; propose a fixed safe local label for live results and the existing fixed controlled-fault label. Review whether any other metadata is needed; do not forward arbitrary values or errors. The projection is semantically the saved approved result, **not necessarily byte-identical** to the persisted object or the original HTTP response.

The existing `parseLocalInteraction` is a brittle browser defense in depth for this pinned demo, not authorization or a server safety boundary. Any revised projection must have a reviewed corresponding client validator before it can be used. Neither validation proves the candidate safe or undoes previously exposed bytes. Stored historical/local candidates remain private and are outside this endpoint's output.

Canonicalization and output schema can change across versions. The current reservation stores a hash but no explicit canonicalization version; previously saved rows may therefore become unrecognizable or fail the new projection after an upgrade. Fail closed and retain the marker; do not guess, silently reinterpret, call the model or delete the row. Versioning, retention, database restore/expiry and migration compatibility require an explicit reviewed decision. Lookup must be principal-scoped even when a user imports an old marker, and must not reveal another principal's record or establish that an imported record belongs to the current database.

## Proposed Playground behavior after approval

1. Keep the original request/key marker in session storage and require it to match before lookup and again after the response. Never overwrite another marker.
2. Offer **Read saved result**, not **retry**, for the uncertain slot. It sends only the original request and key to the read-only endpoint. Keep `NOT_FOUND`, `PENDING`, `CONFLICT`, failure and unavailable states blocked; explain that an investigation is needed.
3. On a valid completed envelope, validate the projected response against the original request; check that the marker still matches, then clear it and render the approved synthetic answer. If any check, storage operation or cancellation fails, retain/block and do not send an interaction. Do not render unvalidated response or exception text.
4. Remove the local same-key interaction retry only once the new endpoint and client behavior are integrated and tested together. Non-local behavior is outside this proposal. Manual export/import remains a best-effort same-tab aid, not a lock; loss of the record and independent actions in other tabs remain possible.

## Review and acceptance tests before implementation is called complete

- Boundary: unauthenticated, wrong session/CSRF, origin, host, socket, method, path, headers, oversized/malformed input and unsupported prompts fail without querying or leaking data. Test separate organization, agent, operation, key and hash; imported records do not bypass scope.
- Storage: missing, pending, conflict and completed match the table above. Exercise concurrent completion/lookup and disappearance after an observed completion; each result is an instant observation and **no path reserves**. Count inserts/updates/deletes and fake provider/engine calls, including repeated, timed-out and cancelled reads. Test primary-read and failure behavior, not only mocked status responses.
- Projection: inject unknown fields, candidate text, malicious model/error strings, invalid sources, inconsistent incident/fault data and malformed/old stored records; assert no unvalidated bytes reach HTTP, logs or UI. Test all four pinned questions, CHAT/SEARCH and controlled fault. Verify the projected metadata and client validator agree without treating the model label as measured provenance.
- Browser: verify all non-completed/failure paths retain the original marker and block new submissions; completed matching response clears only after client validation; changed/missing storage, invalid result, cancellation and reload fail closed. Verify no interaction or model request is made during lookup. Preserve non-local and original Puma behavior.
- Integration: use a disposable local test database, fake provider and actual authenticated listener; explicitly report what was and was not tested. No live provider or project-database mutation is needed for these tests. Review authorization, information disclosure, limits, versioning and data retention independently before any shared contract or deployment decision.

## Decisions still needed

- Reviewer and backend owner; whether this local-only path is acceptable and how it relates to eventual shared API reconciliation.
- Final safe projection, versioning and compatibility for old rows; response/error codes and whether a separate restricted DB role is feasible.
- Retention and deletion policy; separately designed, audited operator resolution for pending/ambiguous calls; durable recovery and cross-tab coordination.
- No promise of exactly-once model calls, generic question safety, real customer delivery, coverage or payment follows from this design.
