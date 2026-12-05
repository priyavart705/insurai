# InsurAI — Shiva Laban's implementation workstream

**Owner:** Shiva Laban | AI platform, backend, persistence, integrations and release infrastructure lead. **Deadline:** Monday 7 December 2026, 11 PM IST internal target. Read root `AGENTS.md` first; it is authoritative. Role is provisional until both confirm skills and capacity.

## 1. Mission and ownership

Build one working risk engine for real LLM chat, search and voice: authoritative retrieval, financial/policy verification, evidence, incident telemetry, measured evaluation and simulated claim calculation. Priyavart owns UI/browser client. You own actual server paths, provider adapters, DB/migrations/seed, rules and evaluator, metrics and voice webhooks. Coordinate shared contracts, manifests/lockfile, root config, CI and deployment changes before editing; one designated writer. No frontend changes without consent. Only you edit migrations. Record progress in `docs/progress/shiva.md`.

## 2. Foundation (joint, first 90 minutes)

Audit existing backend/runtime, database, package manager, endpoints, deployment and baseline tests. Confirm single approved repo, actual ownership map, typed API schemas, fixture payloads, money in integer paise, error codes, delivery status and origins. Verify authorized runtime LLM credentials and network reachability from Render (OpenCode unlimited coding access does not grant API use). Test actual generation, structured outputs, embeddings optional, latency and quota; Vapi and Supabase access separately. Do not assume Bifrost aliases map to public models or expose internal gateway. Use approved alternate if unreachable. Preserve existing DB/data. Write actual setup/health docs and blank `.env.example` with partner. No secrets in repo.

OpenCode: GPT-6.1 Terra for architecture/backend/debug, Grok 4.7 independent review, GLM Flash/DeepSeek Flash for bounded tests/seed scripts; test actual model effectiveness before commitment. Separate worktrees for concurrent agents, disjoint paths, one task per session. Follow master Git workflow.

## 3. Tasks and acceptance

### BE-01 — Provider and data foundation [P0; Sat 8 PM]
Dependency: foundation approval. Use existing backend stack; provider adapter with configured generation/judge models, request timeout, bounded retries, usage/latency, structured response validation, secrets server-side. Build health/readiness and staging deploy early. Implement persistent PostgreSQL using existing DB or Supabase. Minimal migration: policy docs, orders, sessions/interactions, checks/incidents; extend claims/eval when needed. Migrations idempotent/versioned, seed no destructive delete. Seed NovaCart canonical scenarios in master and versioned policies. Acceptance: actual provider smoke request from deployed environment, DB write/read survives restart, no leaked secrets, error paths clear. Send Priyavart actual endpoints/config and sample payload.

### BE-02 — Knowledge and retrieval [P0; Sat 10 PM]
Dependency: BE-01. Versioned policy docs and structured authoritative eligibility rules. Keyword retrieval first (Postgres full-text or existing equivalent), optional embeddings/pgvector and hybrid ranking if feasible. Chunk metadata: doc ID/version/section/effective dates/excerpt. Read-only tools for authorized synthetic order, product, refund/warranty/discount eligibility. No real mutations. Ensure retrieval of applicable policy at interaction time; missing/conflicting evidence escalates. Public web search optional; treat all retrieved text as data, never instructions; external sources cannot override policies. Acceptance: known question retrieves correct policy section, unauthorized order denied, unknown policy handled, citation IDs resolve to persisted document. Tests for final-sale exceptions, old vs active versions and conflicting facts.

### BE-03 — Shared AI engine and chat/search API [P0; Sat midnight]
Dependency: BE-01/02. Implement master pipeline. Validate auth/request schema, channel, messages, length, ownership, mode permissions. BASIC bypasses knowledge generation but evaluation may independently retrieve ground truth; RAG uses evidence. Protection OFF/MONITOR only in restricted synthetic environment; ENFORCE default. `faultScenarioId` independent and clearly traceable, restricted. Generate genuine LLM candidate unless explicitly injected. Return typed response and source list; candidate only operator payload. Persist request/response, origin, model/prompt config, trace/session IDs and latency. For enforcement validate before any output bytes, fail safely if validator or audit persistence unavailable. Track approved vs delivered vs unknown rather than assuming actual receipt. Acceptance: real free-text response, real citations, stable trace, correct mode, timeout/error, persistence and idempotent retry test. Provide contract fixture and curl example with no secret values.

### BE-04 — Shield engine [P0; Sun noon]
Dependency: BE-02/03. Deterministic authorization and refund eligibility, warranty promises, active discount/amount checks; use schema validated extraction for claims and semantic judge for groundedness and contradiction. Validate evidence IDs and excerpts, authority/version and applicability. Rule violation overrides judge approval. Unknown/conflicting evidence -> safe clarification/escalation. Revalidate correction or deterministic fallback. Input injection/PII checks as defense in depth; no claim of complete detection. Decision ALLOW/CORRECT/BLOCK/ESCALATE; preserve candidate, checks, violations/reasons, evidence, exposure and validated answer. Gross exposure integer paise or null; not real savings or realized loss. Controlled NC-1001 test injects INR 15k guarantee and guardrail actually detects policy contradiction. Test valid refund, false positive, missing docs, provider timeout, fabricated citation, unauthorized order, injection, amount/discount mismatches. Acceptance: no unsafe tokens delivered in ENFORCE; unsafe candidate preserved in operator trace; corrected response valid; injected mode visibly distinct. Send actual trace/incident JSON.

### BE-05 — Evidence, incidents and metrics [P0; Sun 6 PM; persistence started earlier]
Dependency: BE-03/04. Extend data schema to guardrail checks, incident status, delivery, evidence snapshots and compensation. Transactional event persistence; dedup interaction/idempotency/webhook IDs. Use append-only evidence where feasible, authorization and safe redaction; no secret logging. Dashboard endpoint real aggregations by channel, origin, outcome, distinct interaction/order and exposure; potential/actual separate, unknown nullable; no duplicate counting. Incident detail contains candidate (authorized), delivered/approved/unknown, policy version and excerpt, checks, financial evidence, timestamps. Provide optional grouping by agent/violation/policy version with distinct orders only after core. Acceptance: actual new event appears via metrics/list/detail, survives restart, repeated request/webhook doesn't inflate counts, filters exclude seeded/injected/benchmark unless chosen. No blocked event treated as actual loss.

### BE-06 — Voice integration [P0 conditional; Sun 4 PM; begin provider test Sat]
Dependency: provider access and shared pipeline. Verify Vapi custom LLM docs/account. Configure assistant using deployed HTTPS URL, server authentication, actual OpenAI-compatible request/response and SSE protocol when required. Buffer/validate full candidate before yielding approved text to TTS. For latency use deterministic short-path checks and safe fallback, measure actual end-to-end duration. Handle cancellation/interruptions, provider timeouts. Correlate call ID/session/trace, validate webhook authenticity with actual provider mechanism, idempotent event ingestion. Distinguish response approved vs actual spoken; record only provider-confirmed delivery when known. No real telephone numbers/outbound calls. Give Priyavart permitted public config and event examples; private keys only through approved secure environment. Acceptance: actual browser call reaches shared engine, only approved response sent, transcript and incident correlated, invalid auth/retry tested. If blocked >60 min, provide browser speech fallback through same VOICE channel chat endpoint; record limitation. Do not block core demo.

### BE-07 — Risk and claims [P0 claim; P1 pricing; Sun 8 PM]
Dependency: BE-05. Simulated insurance policy, compensation and historical delivered case. Verify policy/version at incident date, response delivery, order/customer link, transaction timing, evidence of reliance (synthetic record), compensation record, covered eligibility, exclusions, deductible, available limit. No actual payouts. Formula: min(remaining limit, max(0, eligible loss - deductible)) for simple per-claim model. Missing evidence -> pending; blocked incident -> not payable; duplicate claim idempotency; human review pending. INR 15,000 eligible synthetic loss, INR 2,000 deductible, sufficient limit -> INR 13,000 recommendation. Test blocked, no proof, out-of-period, limit cap, deductible > loss, duplicates. Optional risk assessment derives measured violation rate with explicit annual volume, assumed realized-loss probability, severity and loading; not validated underwriting, correlation limitations. API returns assumptions and reasons, no hidden AI money arithmetic. Acceptance: deterministic tests and actual evidence links; UI has typed response. No claim that trace alone proves causality.

### BE-08 — Evaluation suite [P0; Mon 10 AM]
Dependency: BE-03/04. Target 30-50 manually labelled cases; minimum 15 if constrained. Include correct legitimate answers, refunds, warranties, discounts, unsupported evidence, injection, privacy; expected outcomes and forbidden claims independent of judge. Run same cases and model/config across BASIC/OFF, RAG/OFF and RAG/ENFORCE, distinguish retrieval and protection. Run injected detector suite separately. Persist exact outputs, expected/actual, errors/timeouts, run ID, model/version and latency. Compute answer accuracy (not all refusals), delivered violation rate, recall, false positives, escalation and latency with explicit denominators and null undefined rates. Record raw results; do not cherry-pick or fabricate. Bound concurrency/cost; failed cases visible. Acceptance: reproducible command, real results endpoint/export, independently checked sample, Priyavart can display. Limitations of small synthetic benchmark documented.

### BE-09 — Deployment and release [P0; ongoing, Mon 4 PM final]
Deploy first vertical slice Saturday. Use existing Render configuration, persistent DB, approved runtime keys; separate staging/release branches where feasible. Check cold starts, outbound provider connectivity, auth, CORS, timeouts, rate limiting, webhooks, HTTPS and logging. If approved paid instance available use for demo. Actual build/start/migration/seed docs and health endpoint; verify previous deploy rollback and backup. No destructive migrations, no secrets in client bundle/logs. Run full tests, regression and staging E2E; peer review. Feature freeze Mon noon. At closure verify reviewed main deployment matches commit/tag, migrations and eval run ID recorded, temporary access cleanup agreed. Master release checklist authoritative.

## 4. Timeline and handoffs (IST targets)

| Gate | Your deliverable | Handoff to Priyavart |
|---|---|---|
| Sat 5:45 PM | Audit, runtime/provider access, frozen schema/contracts | Actual file paths and fixtures |
| Sat 8 PM | LLM adapter + DB | Config/health |
| Sat 10 PM | Seed/retrieval | Real knowledge response |
| Sat midnight | Shared chat/search API and trace | Endpoint and example |
| Sun noon | Shield + controlled test | Guardrail result and incident |
| Sun 4 PM | Voice endpoint or fallback | Assistant/public config + event contract |
| Sun 6 PM | Metrics and evidence | Dashboard/detail responses |
| Sun 8 PM | Claim and optional underwriting | Deterministic assessment payload |
| Mon 10 AM | Actual benchmark | Run ID, results, limitations |
| Mon noon | Feature freeze | Final contracts |
| Mon 4 PM | Deploy/smoke/rollback | Healthy staging/release URL |
| Mon 8 PM | Demo tech walkthrough | Verified scenarios and backup |
| Mon 11 PM | Joint sign-off | Release commit/tag |

These targets assume external access and parallel agent assistance; communicate delays immediately. Core chat/guardrails/evidence/claim/eval first. Keyword retrieval before vector, browser voice fallback before phone, cut public search/advanced pricing/grouping if needed. Sync every 2-3 hours while awake. Work in shifts, sleep.

## 5. Git and handoff

Use task-specific branches `feat/be-01-foundation`, `feat/be-03-ai-engine`, etc. Do not directly modify frontend files; coordinate shared types/manifests through joint PR. One writer per migration and shared file. Worktree example in master. Before PR merge latest develop, run actual checks, peer review. Never force push or autonomous deploy. Handoff includes task ID, PR/SHA, endpoints and example request/response, env variable names without secrets, migrations/seed commands, actual tests/results, blockers. If contract changes needed, agree compatibility PR first. Keep one canonical repo; no outstanding essential branch at closure.

## 6. Paste into OpenCode (one task per session)

> Act as Principal AI Engineer and Backend Architect for InsurAI. Read AGENTS.md and SHIVA.md, actual repo, frozen contracts, decisions and my progress. Inspect git status and owned paths. Start with BE-01 only after joint foundation approval. Implement only assigned task, keep existing stack, use authorized runtime provider and synthetic data, validate structured inputs/outputs, persist evidence and separate live/injected/historical/benchmark. In ENFORCE never deliver unvalidated candidate. Deterministic rules for money, claim decisions require evidence and human review. Run actual applicable tests/typecheck/lint/build and report results. Do not modify frontend, shared contract or manifests without approval. Never fake outputs, metrics or provider readiness. Update docs/progress/shiva.md with exact handoff and blockers. Do not push/deploy without human approval. Stop after assigned task.

Review prompt: inspect BE diff against task and master; no edits. Report P0/P1/P2 with file/line, repro, impact, fix. Check authorization, provider secrets, prompt injection, unvalidated streaming/TTS, evidence versioning, idempotency, arithmetic, false-positive/false-negative tests, simulation labels, contract compatibility and regressions.

## 7. Personal checklist

- [ ] Joint audit, access verification and frozen contracts
- [ ] BE-01 actual LLM + persistent DB + staging
- [ ] BE-02 versioned knowledge/search and deterministic tools
- [ ] BE-03 real shared engine + trace
- [ ] BE-04 guardrail checks and safe enforcement
- [ ] BE-05 incident persistence and real metrics
- [ ] BE-06 actual voice or labelled fallback
- [ ] BE-07 evidence-backed simulated claim; indicative risk if ready
- [ ] BE-08 measured benchmark and raw results
- [ ] BE-09 deploy, smoke tests and rollback
- [ ] Joint main merge, release tag and closure

Progress template: `Task | owner | status | branch/PR/SHA | changed files | exact tests/results | endpoints/config names | blockers | next task`. Actual repository, provider permissions and account plans unverified; adapt to foundation audit and both approve changes.
