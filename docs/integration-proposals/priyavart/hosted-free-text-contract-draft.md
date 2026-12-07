# Hosted free-text Playground — proposed first slice

**Historical proposal, superseded by the local first slice.** The owner authorized implementation and waived the two-owner and independent-review gates for this synthetic demo; no partner approval or security review is implied. The actual implementation differs substantially from this proposal: it uses `/api/insurai/hosted/{login,logout,interact}` and `src/contracts/hosted.ts`, not the paths or request/response shapes proposed below. See `docs/HOSTED_DEMO.md` for the implemented behavior and remaining deployment steps. The rest of this document records the original proposal, not the current contract or release status.

## Intended demo

An authenticated demo operator asks a free-text synthetic question, optionally selecting one of the existing synthetic orders. Chat can display a real model candidate, prominently labelled **unverified model output, not a customer answer**. Search retrieves real policy excerpts and can use them to generate an equally unverified candidate. Protected mode must not pretend to validate arbitrary text: when the question is not one of the currently supported fixed scenarios, it returns an explicit escalation without exposing the candidate as an approved answer. Citations are retrieved excerpts, not proof that a model answer is correct or that retrieval found all applicable policies.

Initial scope excludes voice, faults, claims, Radar, comparisons and evaluations. Do not show their controls as working on the basis of chat/search alone. The existing four-question loopback listener remains local-only and must not be proxied to Render.

## Proposed interaction API

Use the frontend's existing proposed paths, `POST /api/insurai/chat` and `POST /api/insurai/search`, not the competing `/api/chat` proposal. This is a compatibility decision to be reviewed, not a change to the legacy APIs. Both use the existing `InteractionRequest` shape with the following deliberately narrower rules:

| Field | First-slice rule |
|---|---|
| `channel` | `CHAT` for chat, `SEARCH` for search; no voice. |
| `generationMode` | `BASIC` or `RAG` for chat; `RAG` for search. |
| `protectionMode` | `OFF` for authenticated operator-only unverified candidates, or `ENFORCE` for safe escalation/fixed supported cases. `MONITOR` is not implemented and must be rejected. |
| `messages` | Exactly one nonempty user message, at most 2,000 characters. No history in this slice. Cap the raw UTF-8 request body at 16 KiB before parsing. |
| `orderId` | Optional; server allowlist the synthetic order references supported by the seed. No arbitrary customer lookup. |
| `sessionId`, `faultScenarioId` | Reject in this slice. |
| `Idempotency-Key` | Required; validate and bind to the operator, operation and canonical request, as in the existing reservation design. |

For illustration only, not an observed request:

```json
{"channel":"SEARCH","generationMode":"RAG","protectionMode":"OFF","messages":[{"role":"user","content":"What is the warranty policy?"}],"orderId":"NC-1002"}
```

### Proposed response and honest labels

Retain the current `InteractionResponse` fields and add `resultKind` (`UNVERIFIED_CANDIDATE`, `SAFE_ESCALATION` or `FIXED_DEMO_ANSWER`) and `retrievalStatus` (`NOT_REQUESTED`, `MATCHED`, `NO_MATCH`, `INCOMPLETE`, or `CONFLICT`). These are proposed contract changes: the frontend and backend must agree before implementation. All responses are synthetic-operator-only and `Cache-Control: no-store`.

- `OFF`: place model text only in `candidateResponse`; `resultKind` is `UNVERIFIED_CANDIDATE`. Set `response` to a nonempty safe notice that the candidate has not been verified; use `decision: ESCALATE` and `deliveryStatus: NOT_DELIVERED`. The UI presents the candidate in a visibly unverified operator panel, never as an approved or delivered customer answer. `BASIC` has no policy retrieval. RAG requires `MATCHED` evidence before a model call; missing, incomplete or conflicting evidence produces a safe escalation, not a fabricated answer.
- `ENFORCE`: for arbitrary questions, return a deterministic human-review escalation and no candidate text. Existing fixed answers can only be supported if the exact question, order, required evidence and persisted trace pass their existing checks; identify these as `FIXED_DEMO_ANSWER`, not general verification. Do not issue a model call solely to manufacture an escalation.
- For retrieval-only escalations, make it explicit that no model was called; do not use a model name or origin label to imply one was. Define a mutually agreed representation for this case before implementing: the current contract's mandatory `model` and `origin: LIVE` alone do not express it reliably.
- `sources` contain only returned database excerpts and their actual versions; `violations` must not imply an arbitrary candidate was checked. Financial amounts remain `null` when unknown. The provider candidate and the user question are synthetic-only and may be persisted; their retention and access must be agreed before implementation.
- A trace and replayable response must be persisted before returning any successful result. Reuse or adapt existing persistence only after the owner checks that its mandatory candidate/approved-response fields represent these states accurately. In particular, `completeRequest` currently requires a nonempty candidate and always writes `response` to `approved_response`; it cannot simply be used unchanged for retrieval-only or unverified output.

The current browser adapter understands only the earlier fields and treats `response` as the answer. It needs an agreed additive parser and distinct UI for these result kinds; simply returning this JSON to the current screen would be misleading. `parseLocalInteraction` remains specific to the separate local prototype.

## Identity, limits and errors — proposal

- Configure a shared demo access secret and a separate session-signing secret on the server; never put either secret in the repository, browser bundle, URL, logs or chat. A same-origin sign-in exchanges the shared secret for a short-lived, `HttpOnly`, `Secure`, `SameSite=Strict` session cookie; the server derives the synthetic operator identity. Sign-out clears the cookie. Do not reuse the local listener's loopback-only cookie or trust user-provided organization IDs.
- Require HTTPS, a configured exact allowed origin on login and mutation requests, strict body validation, and CSRF protection. The sign-in endpoint itself needs a durable failed-attempt limit. All protected interaction endpoints reject anonymous or expired sessions before accessing the database or provider.
- Before each new provider call, atomically enforce a shared durable request budget and concurrency limit across instances and restarts. Proposed conservative defaults for review: one active call and at most 50 calls per UTC day for the demo. Same-key replay must not consume a new provider call. A configured **provider-side hard spend cap** is also required; application counters alone do not limit provider billing. Confirm the actual cap and provider support before a real call. Bound provider input and output and set provider timeout; the current adapter does not request an output-token limit.
- On a completed identical key, return the saved response; changed input with the same key is a conflict. A pending key stays pending when the provider outcome or database commit is uncertain; do not auto-reissue the call or delete the reservation. A read-only status/recovery design and an explicit operator procedure are required before enabling retries. Display uncertain status rather than silently starting a new key.
- Proposed error envelope: `{ "error": { "code": "...", "message": "...", "retryable": false } }`. Proposed statuses: 400 invalid request, 401 unauthorized, 403 forbidden origin/mode, 409 pending or conflicting key, 413 oversized body, 429 budget/attempt limit, 503 database/provider/configuration unavailable. Do not return provider payloads, stack traces or credentials. Any retry guidance must distinguish a known pre-call rejection from an uncertain provider outcome.

## Acceptance before release

1. Both owners agree the complete contract, backend writer, access mechanism, candidate retention and a reviewer; preserve each owner's files and migration ownership. Review compatibility with existing client, storage and legacy routes.
2. Confirm provider/data-handling authorization and hard budget. Review the exact synthetic Render database target, backup/recovery and existing migration checksums before separately authorizing migration and seed. A 200 `/health` confirms neither schema nor a model call.
3. Test sign-in, unauthorized access, CSRF, raw body bounds, arbitrary questions, unavailable/conflicting evidence, injection, malicious provider output, durable limits under concurrency/restart, same-key replay/conflict/pending, provider/database errors and mandatory persistence. Verify `ENFORCE` does not return raw candidates for arbitrary questions.
4. Stage and run one authorized synthetic real-provider example; verify actual source excerpts and the rendered unverified label, plus legacy `/pain` regression. Obtain independent review and release authorization; then deploy and check the actual SHA and hosted flow. No fixture may silently replace a failed live request.

**Historical unknowns at drafting time:** backend ownership, provider cap, schema state, backup and provider connectivity. See the current handoff and `docs/HOSTED_DEMO.md` for updates; this draft is not a record of implementation or hosted release.
