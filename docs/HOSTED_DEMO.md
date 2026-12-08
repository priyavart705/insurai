# Restricted synthetic hosted Playground

Status: initial implementation, not a production system or a general-purpose answer verifier. The owner authorized this implementation and waived the two-owner/independent-review gate for the demo; no review is implied. Do not enter real customer information. Legacy SQLite APIs and the other lab pages are unchanged and may not work end to end.

## What it does

`/playground` signs into a shared synthetic operator session. Chat supports Basic and policy-grounded Knowledge modes; Search uses Knowledge. Model output is clearly labelled **unverified operator-only**, not customer advice. Policy search uses best-effort English keyword retrieval: citations are source excerpts, not proof the answer is correct. Protected mode uses the existing fixed evidence-backed substitution for four exact questions; all other questions escalate without a model call. It does not check arbitrary generated answers. Voice, comparison, Radar, claims and evaluation are not connected to these new hosted traces.

`POST /api/insurai/hosted/login`, `/logout`, and `/interact` are the new isolated endpoints; the previously proposed `/api/insurai/chat` and `/search` remain unimplemented. The interaction request and result types are in `src/contracts/hosted.ts`. Requests use one synthetic question (up to 2,000 characters) and optional allowlisted order, with an idempotency UUID. Successful responses and synthetic input/evidence are persisted in `insurai_demo.hosted_requests`, separate from the older local-demo traces. Unknown or incomplete knowledge escalates. Neither model output nor fixed examples create simulated claims or measured benchmark results.

The server requires a session, exact origin, custom header and JSON body. Sign-in has a global durable attempt limit. Model reservations are persisted before calling the provider; completed same-key retries replay, conflicting input fails, and uncertain pending requests are not automatically retried. Up to 50 model reservations per UTC day and one active call for two minutes are enforced through Postgres; unresolved calls consume quota. These limits are **not a billing cap**. Use a provider-side hard spend limit as well. Max requested output is 400 tokens; provider compatibility must be checked.

## Deployment configuration

Before setup: confirm the exact database target is the dedicated synthetic database, inspect current schema and migration checksums, and take an appropriate backup. Run `npm run db:migrate` and then `npm run db:seed` against that target; migrations are transactional and seed is insert-only, but neither is a backup. These commands have only been tested against disposable local PostgreSQL, not Render. Free Render shell is unavailable; use an approved deployment method and do not print credentials. No automatic production migration has been configured.

Set these server-only Render environment variables, without sharing values in chat or committing them:

- `DATABASE_URL`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`: existing database and OpenAI-compatible provider settings.
- `LLM_NVIDIA_DISABLE_THINKING=1`: optional NVIDIA-specific compatibility setting, accepted only for `https://integrate.api.nvidia.com`. It sends `chat_template_kwargs.enable_thinking=false` so reasoning tokens do not consume the entire 400-token response budget. Leave unset or `0` for other providers; other values or hosts fail configuration. This does not verify or protect model output.
- `INSURAI_DEMO_ORIGIN`: exact HTTPS origin, e.g. `https://insurai-os7n.onrender.com` (no trailing slash).
- `INSURAI_DEMO_PASSWORD`: a unique high-entropy password of at least 24 bytes, delivered privately to the demo operator.
- `INSURAI_DEMO_SESSION_KEY`: a separate random secret of at least 32 bytes. Rotating it invalidates sessions.
- `INSURAI_PROVIDER_BUDGET_CONFIRMED=1`: set **only after** confirming a provider-side hard spending cap and authorized synthetic data handling. The owner confirmed the cap is set; it was not independently inspected. Without this variable, live model requests fail closed. Protected examples require the database but no provider call.

The operator password and session key must not be public client variables. Share the password privately; never send it in a URL or log. Sessions expire after four hours; logout clears the browser cookie but does not revoke copies of an existing session. A leaked session can be invalidated by rotating the session key. Global login limits can temporarily lock everyone out. Free Render may spin down and delay the first request. The Render free database has no managed backups or point-in-time recovery and is currently scheduled to expire on 6 January 2027; establish a separate backup/recovery plan before relying on it.

## Smoke test and recovery

After deployment, verify the actual commit, `/pain`, `/health`, and a sign-in using the private password. Test an exact protected example (no provider call); then, only after the provider cap is confirmed, ask a synthetic free-text warranty question in Knowledge mode. Check the visible **unverified** label, configured model identifier, policy citation and persisted trace. The provider adapter records the requested model identifier, not independent confirmation of the model actually used. Test Search and an unsupported protected question. A successful health check only verifies database reachability and provider configuration, not schema or model connectivity.

An uncertain request is retained in the current tab's session storage, including the synthetic question and request key. Do not submit a new key for the same uncertain call. “Check / retry original request” is a mutation, not a read-only status check: a completed request replays and a pending one stays pending, but if no reservation exists the retry can start the original call. Investigate uncertain outcomes first. Closing the tab can lose this recovery record. Pending reservations are never automatically reissued. Stored synthetic prompts, candidates, order snapshots and sources need a retention/access policy before any wider use.
