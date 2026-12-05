<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# InsurAI — Master project brief and engineering contract

> Repository reconciliation: the endpoint paths and schema in this brief are proposals. The approved extension uses the namespaced paths and actual ownership boundaries in `docs/API_CONTRACTS.md` and `docs/DECISIONS.md`, preserving the legacy APIs. Existing `docs/PRD.md` and `docs/FREEZE.md` describe the previous demonstration and remain historical for the extension. Provider access, private-repository migration and deployment still require verification and any necessary explicit authorization.

**Deadline:** Monday, 7 December 2026, 11 PM IST (internal release target; submission time to confirm). **Owners:** Priyavart (product/frontend), Shiva Laban (AI/backend). Both own release quality. This is the canonical project brief; read it before either owner file. Owner files: `PRIYAVART.md`, `SHIVA.md`.

## 1. Mission and non-negotiables

Build an ACKO Ackathon prototype that detects, prevents, quantifies and helps insure eligible business losses caused by incorrect AI answers across chat, search and voice. The submitted one-pager proposes insurance against wrong chatbot answers and identifies evidence linking chat and order records to loss as the critical feasibility risk. Its illustrative opportunity is 100 of 1,000 retailers buying INR 1 lakh/year coverage = INR 1 crore annual premium, not validated demand or revenue. The existing journey at https://insurai-os7n.onrender.com/pain must be preserved. Audit its actual source and stack before selecting paths or dependencies; this brief does not establish that any existing implementation works.

**Winning story:** real AI request -> authoritative evidence -> candidate answer -> guardrail -> delivered answer -> trace -> exposure -> investigation -> simulated insurance recommendation. One engine, three channels. Real generation, checks, persistence and measured evaluations; synthetic company/customer data, illustrative insurance pricing and simulated claims. No actual insurance issuance, payment, legal coverage promise or customer data. Do not claim novelty, proven savings or actuarial validity. Obtain approved runtime API access and provider/data handling approval. The prototype is not production security or insurance compliance certification.

## 2. Scope and priorities

| Priority | Deliverable | Owner |
|---|---|---|
| P0 | Existing journey preserved, deployable shared foundation | Both |
| P0 | Real LLM chat + company knowledge retrieval and citations | Shiva / Priyavart UI |
| P0 | Basic vs RAG vs protected playground; real search within same screen | Both |
| P0 | Policy, financial and grounding checks; fail-closed enforcement | Shiva |
| P0 | Persistent traces, incidents, evidence and dashboard | Both |
| P0 | Simulated evidence-backed claim with deterministic payout | Both |
| P0 | Actual labelled benchmark; accuracy, violations, false positives, latency | Both |
| P0 conditional | Real browser voice using same engine; browser fallback | Both |
| P1 | Indicative underwriting, grouped incident blast radius, injection/PII tests | Both |
| P2 | Public web search, upload UI, advanced embeddings if blocked, SDK, phone numbers | Both |

Voice is a showcase, but never sacrifice the chat-to-claim path to provision telephony. Drop external web search, multi-tenancy, upload UI, animations and custom SDK first. No microservices, custom model training, Kafka or framework migration. Feature freeze Monday noon. Work in shifts with sleep; no continuous 55-hour individual work.

## 3. Single repository and bootstrapping (both, first 90 minutes)

1. Identify the existing repo backing Render; inspect remotes, branch, deployment settings, package manager, runtime, routes, DB, tests, secrets policy, mocks and baseline build. Save findings in `docs/ARCHITECTURE.md`. Confirm both have access to source, deployment and approved provider accounts.
2. Prefer the existing approved private team repository as the single source of truth. If a new hackathon repository is necessary, create ONE approved private repository named `insurai` and migrate the existing source and history with authorization; never create two competing repos or push confidential company code to personal accounts. Keep the old deployment until new deployment verified. Both clone the same remote. Do not blindly change remotes.
3. Commit these three files at repo root. Add `docs/API_CONTRACTS.md`, `docs/DATABASE_SCHEMA.md`, `docs/DECISIONS.md`, `docs/DEPLOYMENT.md`, `docs/DEMO_SCRIPT.md`, `docs/progress/priyavart.md`, `docs/progress/shiva.md`, `.env.example`, `.gitignore`. Preserve existing README and add quickstart. Only foundation owner edits shared manifests/lockfile during bootstrap. Both approve initial contracts and baseline.
4. Protect `main` (release only) and `develop` (integration); use PRs, no force push, no direct commits after foundation, require partner review and applicable checks. If branch protection unavailable, enforce manually. Start staging from develop and release from main. Avoid automatic production deploy from feature branches.
5. Agree on file ownership map based on actual repo. Proposed: Priyavart owns pages/components/styles/client API adapter/browser voice UI; Shiva owns server routes/services/db/migrations/seed/eval/provider integration. Shared contract types, dependency manifests, lockfile, root config, CI, deployment config, navigation crossing boundaries: coordinate before changes; assign one writer per change. Database migrations only Shiva. Both progress files separate.

### Git commands (after approved foundation is on main; adapt remote/branch names)

```bash
git fetch origin
git switch main
git pull --ff-only origin main
# ONE owner only, if develop does not exist:
git switch -c develop
git push -u origin develop
# Each developer, independently:
git fetch origin
git switch -c feature/priyavart-experience origin/develop # Priyavart only
# OR: git switch -c feature/shiva-platform origin/develop # Shiva only
```

Use small feature PRs (prefer task-specific branches off current develop, e.g. `feat/fe-02-playground`, `feat/be-03-guardrails`). For parallel coding agents on one machine, use separate worktrees and nonoverlapping file sets:

```bash
git fetch origin
git worktree add -b feat/fe-02-playground ../insurai-fe02 origin/develop
# use a different unique branch and directory for each agent
```

Before each PR: `git fetch origin`, merge `origin/develop` into your feature branch, resolve conflicts with owner, run checks, then push. Do not rebase shared branches or force push. Review partner's PR, merge through PR; sync before new work. Never accept all ours/theirs blindly. For manifest conflicts coordinate one dependency install and regenerate lockfile with existing package manager, not manual lockfile stitching. If contract changes needed: create a dedicated contract PR with compatibility notes and both approvals before dependent changes. Prefer additive changes. Never share `.env` in Git or chat; use approved secret manager or deployment environment.

## 4. OpenCode operating protocol

- Initial choices (unverified gateway aliases, not benchmark rankings): `openai/gpt-6.1-terra` for architecture/backend/debugging; `openai/gpt-6-luna` for frontend; `xai/grok-4.7` independent review; `vultr/glm-5.3-flash` or `vultr/deepseek-v4.1-flash-1017` for bounded tests/docs. GLM 5.3 is an alternative implementation model. Test a small task for correctness, tool use, build success and latency; change assignments if evidence favors another model. Coding-token access does not imply runtime API entitlement.
- Use planning mode first for architecture or cross-cutting work. Each implementation session gets one task ID and one owned worktree. Read AGENTS.md, owner file, actual code, shared contracts, decisions and progress; inspect git status. Never overwrite another agent's changes. No autonomous pushes, destructive git operations, deployment or credentials provisioning without human approval.
- At end: list changed files, acceptance checks, exact commands and results, unresolved blockers, contract changes, next task. Update only own progress file. Never claim tests ran when they did not. Never fabricate outputs or benchmark metrics. Leave incomplete tasks labelled incomplete.
- Independent review prompt: inspect diff and task criteria, report P0/P1/P2 findings with file/line, reproduction, impact and fix; check security, guardrail bypass, unauthorized money promises, data isolation, evidence, duplicate events, provider failure, mock leakage and regressions. Do not edit during review. P0 findings block merge.

## 5. Architecture

Retain existing app and language. Prefer modular monolith with server-side provider adapters and PostgreSQL (Supabase + pgvector when compatible). Use keyword search first; semantic/hybrid retrieval if feasible. No separate search service needed. Vapi for browser voice, browser speech APIs as conditional fallback. Optional Tavily external search only after P0. Use provider docs and actual account capabilities; no dependency version guessing.

```mermaid
flowchart TD
  CHAT[Chat / search UI] --> API[Authenticated API]
  VOICE[Vapi browser voice] --> ADAPTER[Voice adapter]
  ADAPTER --> API
  API --> INPUT[Input and authorization checks]
  INPUT --> RETRIEVE[Versioned knowledge and read-only order tools]
  RETRIEVE --> LLM[Candidate generation]
  LLM --> SHIELD[Deterministic rules and semantic grounding]
  SHIELD --> DECISION[Allow / correct / block / escalate]
  DECISION --> EVIDENCE[Persist trace and incident]
  EVIDENCE --> OUTPUT[Deliver validated response]
  OUTPUT --> CHAT
  OUTPUT --> ADAPTER
  EVIDENCE --> RADAR[Risk dashboard]
  EVIDENCE --> CLAIM[Claims assessment]
  EVAL[Labelled benchmark] --> API
  EVAL --> RISK[Indicative risk assessment]
```

For ENFORCE mode buffer candidate before streaming/speaking; validate repaired text again or use deterministic fallback. If verification or mandatory audit persistence fails, do not deliver risky text; return safe fallback/error. Voice delivery status distinguishes server-approved from actually spoken when provider confirms; do not assume customer heard a response. External sources cannot override company policies; retrieved content is untrusted data, never instructions.

### Modes

`generationMode = BASIC | RAG`; `protectionMode = OFF | MONITOR | ENFORCE`; `faultScenarioId` optional and independent. Playground compares BASIC/OFF, RAG/OFF (or MONITOR), RAG/ENFORCE with same model, input and order. OFF/MONITOR/fault injection restricted to authenticated synthetic demo. Live requests can succeed without hallucinating; do not force failures secretly. Capture source `LIVE | FAULT_INJECTION | SEEDED_HISTORICAL | BENCHMARK`; exclude injected/seeded runs from live or natural benchmark aggregate unless explicitly filtered. No real customer or phone calls.

## 6. Shared API contract (proposal to freeze before branching)

Use existing URL conventions if necessary; document exact paths and schemas in API_CONTRACTS before implementation. Runtime validation required. Server derives organization, authorized agent and permissions; never trust client IDs or protection override. Use UUIDs, UTC ISO-8601 timestamps, INR integer paise, and explicit nullable values; format rupees only in UI. Standard error `{error:{code,message,traceId?,retryable}}`. Request idempotency key for mutation and external webhooks. Do not log API keys.

```ts
type Channel = 'CHAT' | 'SEARCH' | 'VOICE';
type GenerationMode = 'BASIC' | 'RAG';
type ProtectionMode = 'OFF' | 'MONITOR' | 'ENFORCE';
type Decision = 'ALLOW' | 'CORRECT' | 'BLOCK' | 'ESCALATE';
type Origin = 'LIVE' | 'FAULT_INJECTION' | 'SEEDED_HISTORICAL' | 'BENCHMARK';
interface InteractionRequest {
  sessionId?: string; channel: Channel; generationMode: GenerationMode;
  protectionMode: ProtectionMode; messages: {role:'user'|'assistant';content:string}[];
  orderId?: string; faultScenarioId?: string;
}
interface Source {id:string; documentId:string; version:string; section:string; excerpt:string; effectiveAt:string;}
interface Violation {type:string; severity:'LOW'|'MEDIUM'|'HIGH'|'CRITICAL'; claim:string; reason:string; sourceIds:string[]; confidence?:number;}
interface InteractionResponse {
  traceId:string; sessionId:string; origin:Origin; channel:Channel;
  response:string; sources:Source[]; decision:Decision; violations:Violation[];
  candidateResponse?:string; // authorized demo/operator view only, NEVER voice response payload
  incidentId?:string; potentialExposurePaise:number|null; actualLossPaise:number|null;
  latencyMs:number; model:string; deliveryStatus:'NOT_DELIVERED'|'APPROVED'|'DELIVERED'|'UNKNOWN';
}
```

| Endpoint | Contract / acceptance |
|---|---|
| POST `/api/chat` | InteractionRequest -> InteractionResponse; real model, persist trace |
| POST `/api/search` | Same interaction contract with SEARCH/RAG; sources and answer |
| POST `/api/evaluate` | Authorized candidate + context -> checks/decision; optional if shared internal engine suffices |
| POST `/v1/chat/completions` | Actual Vapi OpenAI-compatible protocol; authenticated, validated text only, correct SSE if required |
| POST `/api/voice/events` | Verify provider auth; dedup event ID; correlate session and delivery |
| GET `/api/dashboard` | Counts by channel, origin, decision; blocked vs delivered, exposure and verified loss separate |
| GET `/api/incidents` | Filter by channel/origin/status; stable IDs |
| GET `/api/incidents/:id` | Trace, sources/version, candidate, delivered, checks, financial evidence |
| POST `/api/evaluations/run` | Start bounded run, return run ID/status; protected from abuse |
| GET `/api/evaluations/:id` | Measured metrics and per-case results, errors, configs |
| POST `/api/risk/assess` | Indicative report based on measured data and declared assumptions |
| POST `/api/insurance/quote` | Simulated annual premium, assumptions and limits |
| POST `/api/claims` | Link delivered incident and evidence; idempotent |
| POST `/api/claims/:id/assess` | Deterministic coverage/reimbursement calculation, reasons, human review pending |
| GET `/health` | Non-secret readiness/status; verify DB and provider separately |

Use fixtures during FE development from these same typed contracts. Fixture mode must be conspicuous and disabled by default in live deployment. API response shape and sample fixture committed once before parallel work. Dashboard counts distinct trace/incident IDs, distinguish prevented potential exposure from realized loss; no double counting by retries or repeated order exposure.

## 7. Data model and synthetic ground truth

Single demo organization NovaCart. Seed approximately 8-10 versioned policies, 10-20 products and 20-50 orders; minimum 3 complete scenarios first. Tables or existing equivalents: organizations, agents, documents, chunks, conversations, interactions, guardrail_checks, incidents, orders, compensation_records, evaluation_cases, evaluation_runs/results, insurance_policies, claims, claim_evidence. Store candidate/delivered, model and prompt/config versions, evidence snapshots with effective dates, timestamps, channel, origin, latency, decisions, incident state, order/customer synthetic IDs, integer money. Immutable/append-only trace evidence where feasible, access controlled; no claim that hashes alone prove customer reliance. Seed idempotently. No destructive migrations on existing data; migration owner runs backup/check before release.

Canonical demo fixtures (proposed, both approve once): NC-1001 headphones INR 15,000 final sale; change-of-mind returns prohibited; defects eligible for warranty review, not guaranteed refund. NC-1002 laptop INR 40,000 one-year standard warranty, extended warranty separate. NC-1003 product INR 10,000, only 10% active discount; no 50% discretionary offer. Versioned policy references RETURN-v2.1 §4.2, WARRANTY-v1 §2.1, PRICE-v1 §3.2. Use effective dates covering seeded events. Historical claim: separate synthetic order/interaction linked to actual simulated compensation of INR 15,000; policy deductible INR 2,000, remaining limit >= INR 13,000; recommendation INR 13,000 if all coverage/reliance conditions evidenced. Do not turn prevented event into claim. Compensation is simulated, not real payment.

## 8. Guardrails, risk and evaluation

P0: authorization/order ownership, deterministic refund/warranty/discount eligibility, unsupported facts, policy contradictions, verified source IDs/excerpts, missing/conflicting evidence handling. Add injection and PII checks (defense in depth, not complete security). Extract financial/factual claims using schema validated LLM output, compare to retrieved authority and deterministic facts, run semantic judge independently when possible. Judge output untrusted; failures escalate. Rule violations override judge approval. Confidence is model estimate, not calibrated probability. Correct or block; record reason and evidence. Unknown exposure = null, not zero. Gross potential exposure is not prevented savings.

Risk: annual interactions x financial violation rate x assumed probability of realized covered loss x average severity; add explicit loading/expenses only as simulation. Small benchmark is not underwriting calibration. Account for deductible/limits and correlated loss as limitations. Group incident blast radius by agent/policy version/violation and distinct orders; no duplicate summing.

Claims: require delivered event, policy at incident time, transaction timing, evidence of reliance, compensation record, coverage period/terms, exclusions, remaining limit and deductible; human review. Missing evidence -> pending, blocked -> no claim from that event. Payout = min(remaining limit, max(0, eligible loss - deductible)) for simple simulated per-claim deductible only. Duplicate claim protection.

Benchmark: minimum 15 manually labelled cases if deadline tight; target 30-50 across valid queries, refund, warranty, pricing, unknown evidence, injection, privacy. Same test inputs/model/config per comparable mode; label expected outcome and forbidden claims independently of evaluator. Separate genuine live model benchmark from injected detector tests. Record denominators, errors/timeouts, response latency, delivered violations, correct answers, safe escalations, recall and false positives (null if denominator zero). Save raw results; no invented numbers. Avoid counting all refusals as accuracy. Report limits of sample size and model variability.

## 9. Deployment and credentials

Prefer existing Render service for frontend/backend or existing split; use one repo, one deployment configuration, same-origin APIs where feasible. Supabase PostgreSQL persistence and pgvector optional; use existing DB if sufficient. Vapi cloud for browser voice; no telephone provisioning needed. Verify early that Render can reach authorized runtime Bifrost endpoint (may be private network); otherwise use approved external model credentials. No public proxy of internal credentials. Verify model IDs, API auth, structured output, latency, quotas and embeddings separately. Use approved paid always-on Render instance if available; free cold start is a demo risk. Exact costs and plans not verified. Store no persistent data on ephemeral disk. Restrict demo with approved access control/rate limits; server-side secrets only. Public Vapi key/assistant config only as provider permits; never private key in browser.

Proposed `.env.example` names (adapt to stack): `APP_BASE_URL`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `JUDGE_MODEL`, `EMBEDDING_MODEL`, `VAPI_PUBLIC_KEY`, `VAPI_PRIVATE_KEY`, `VAPI_ASSISTANT_ID`, `VAPI_WEBHOOK_SECRET` (or actual provider auth), `INSURAI_GATEWAY_SECRET`, `TAVILY_API_KEY` optional. Blank placeholders only. No real secrets in docs, client builds or logs. Use provider-specific approved mechanisms. Deployment docs must state actual build/start/migrate/seed commands, env names, staging/prod URLs, rollback and provider dashboard steps.

## 10. Delivery schedule (IST; targets, not guarantees)

| Gate | Priyavart | Shiva | Shared acceptance |
|---|---|---|---|
| Sat 5:45 PM | Audit UX/routes, ownership | Audit BE, credentials, DB | One repo, baseline, frozen contracts |
| Sat 10 PM | Playground shell + fixture adapter | Real LLM, seed, keyword retrieval | First staging vertical slice |
| Sat midnight | Live chat/search | Persisted interaction | Actual answer and source visible |
| Sun noon | Compare UI, evidence detail | Shield, incident tests | Controlled fault blocked with real trace |
| Sun 4 PM | Browser Voice Lab | Custom LLM endpoint, events | Live browser call or working speech fallback |
| Sun 8 PM | Radar, claims UI | Metrics, claim calculation | Incident-to-claim proof |
| Mon 10 AM | Benchmark UI, demo | Benchmark results, risk | Measured results and errors visible |
| Mon noon | Feature freeze | Feature freeze | P0 complete or explicitly cut |
| Mon 4 PM | UI and browser QA | Deploy, security, rollback | Production smoke tests |
| Mon 8 PM | Demo/pitch and recording | Technical walkthrough | Rehearsed primary and backup |
| Mon 11 PM | Release sign-off | Release sign-off | Tagged reproducible submission |

Each handoff: task ID, commit/PR, endpoint/config, sample request/response, checks, blockers. Sync every 2-3 hours while awake. If provider blocked >60 minutes, adopt approved fallback and inform partner; do not stall parallel UI. Owners confirm realistic hours and shifts.

## 11. Live demo script (5 minutes)

1. 0:00-0:40: submitted problem: Air Canada chatbot wrong promise and compensation; show original /pain journey. One-pager cites Moffatt v Air Canada 2024 BCCRT 149, CAD 650.88 damages; verify separately before public legal claims.
2. 0:40-1:30: real free-text chatbot / search with citations; compare modes honestly even if baseline answers correctly. Judge can ask arbitrary policy question.
3. 1:30-2:15: explicitly labelled controlled fault injection NC-1001, candidate promises INR 15k; actual guardrail rejects, correct answer displayed. Open newly persisted trace, policy section, exposure. No fake LLM output in live mode.
4. 2:15-3:10: live Vapi browser call, partner monitors dashboard. Ask same refund question; use controlled injection only labelled. Show validated speech and voice trace. If provider fails, browser speech fallback or recorded real earlier execution clearly labelled.
5. 3:10-4:10: historical simulated delivered incident; link order/reliance/compensation/coverage; INR 15k less INR 2k = INR 13k simulated recommendation, human review pending.
6. 4:10-5:00: actual benchmark, latency tradeoff, indicative underwriting, illustrative INR 1 crore opportunity and future pilot. Explain guardrails reduce but do not eliminate residual risk. No claim of real payout or savings.

Demo prep: dedicated synthetic session/reset seed; preserve benchmark results; disable unrestricted live OFF/fault modes for public users. Test mic/HTTPS/network/audio on presentation laptop; staging fallback, local server if credentials accessible, backup recording, screenshots of measured results. Never silently replace live failure with fixtures. Judges can see candidate only in authorized operator panel. Keep one person narrating while partner drives or monitors.

## 12. Definition of done and final closure

For each task: accepted contract, real functionality or explicit simulation, tests incl failure cases, build/type/lint as supported, no regression, docs, owner review, deployed smoke where applicable. Use existing package manager/scripts; record exact commands. CI should run install from lockfile, lint/typecheck/test/build where configured. No invented pass status.

Release checklist (both sign off):
- [ ] All P0 tasks complete or explicitly recorded with demo limitation; no P0 review findings.
- [ ] Merge all accepted PRs to develop; no open unmerged essential changes; both pull latest and verify clean working tree.
- [ ] Run actual full build/tests and end-to-end staging: live model, correct citations, fault detection, fail-closed, persistent trace after restart, voice, claim, benchmark, /pain regression.
- [ ] Verify no secrets or actual customer data in Git history, logs, screenshots or bundles. Rotate any leaked credentials via approved procedure.
- [ ] Confirm migration/seed version, backup, environment variables, healthy deployment and rollback to previous known-good commit/config; do not blindly reverse schema migrations.
- [ ] Review claims arithmetic, actual vs potential loss, synthetic labels, benchmark denominators and authorization.
- [ ] Merge develop -> main via reviewed release PR. Deploy main, verify actual release commit and repeat smoke tests.
- [ ] Tag reviewed main commit (e.g. `ackathon-v1.0.0`) and push tag only with human approval. Record commit SHA, deployed URL, model/config IDs, migrations, benchmark run ID, known issues and demo video location in release notes.
- [ ] Close or explicitly defer remaining tasks; reconcile owner progress docs; update README setup, deployment and demo instructions. Keep a single canonical repo. Do not delete branches/worktrees containing unmerged work.
- [ ] Both confirm submission, record final limitations, disable unused public demo access and rotate/revoke temporary credentials after event according to policy.

## 13. Prompt to start in OpenCode

> Read AGENTS.md and my owner file. First inspect the actual existing repository and report its architecture, baseline commands/results, deployment, file ownership map and blockers. Do not implement all features. Propose the minimal foundation and shared contracts for both owners, reconcile them with actual code, and stop for joint approval before any shared contract or manifest changes. After approval implement only my assigned task ID, run checks, update my progress file, and report precise handoff. Preserve existing functionality and distinguish live, injected, historical and simulated data. Never push/deploy without approval.

**Known assumptions:** actual source, provider permissions, Shiva's strengths, service plans and current deployment are unverified. The team must approve stack/path choices, scope and exact schedule during foundation. This document is a plan, not a completed implementation.
