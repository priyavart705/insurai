# InsurAI — Priyavart's implementation workstream

**Owner:** Priyavart Vashisht | Product, frontend, UX, integration and demo lead. **Deadline:** Monday 7 December 2026, 11 PM IST internal target. Read root `AGENTS.md` first; it is authoritative. This role assumes your frontend strengths; jointly approve boundaries after repository audit.

## 1. Mission and ownership

Own the complete user-facing journey from existing `/pain` to real AI chat/search, guarded voice, evidence and insurance. Build the smallest polished experience that proves the shared engine, not many disconnected pages. Shiva owns AI/business logic, persistence and provider/server integration. You own pages, components, design tokens, browser client, UI fixtures and UI tests in the actual paths agreed in foundation. Shared files (types, API contracts, root manifests, lockfile, CI, config, navigation touching both) need joint agreement and one designated writer. Never independently change a BE contract or schema. Record progress only in `docs/progress/priyavart.md`.

## 2. Before coding (joint foundation, first 90 minutes)

- Read master, inspect existing repo, route tree, framework, package manager, design system, `/pain`, quote/claim flow, deployment and baseline checks. Document actual findings. Capture existing behavior for regression tests.
- Verify shared private repo access, staging and deployment permissions; agree on one `develop` and reviewed `main` release, no second repo. Agree actual ownership paths and freeze shared types + fixtures before branching.
- Create own feature branches from latest develop, use separate worktree for every concurrent coding agent. Keep ownership disjoint; no two agents editing same components. Coordinate shared dependency installs with Shiva. See master Git commands.
- Choose GPT-6.1 Terra for planning/complex debugging, GPT-6 Luna for UI implementation, Grok 4.7 for independent review, GLM Flash/DeepSeek Flash for bounded tests. These are provisional alias-based choices, run a small test first.

## 3. Feature map and task acceptance

### FE-01 — Shell, navigation and client contracts [P0; Sat 8 PM]
Dependency: jointly approved foundation. Preserve existing landing and insurance journey. Reuse current UI library; no framework migration. Add a clear Launch InsurAI CTA. Proposed navigation: Playground (Chat/Search tabs), Voice Lab, Radar (incident drawer), Insurance (risk/claims), Evaluations (tab or section). Adapt route names to actual app. Build shared API adapter, typed response, request timeout/cancel/error handling and explicitly labelled fixture mode using frozen contracts. Synthetic order selector and mode labels. Keep production fixture mode off. Acceptance: old `/pain` and existing routes work, navigation works at desktop/mobile, real and fixture states clearly distinguishable; baseline checks pass.

### FE-02 — Real AI playground and search [P0; Sat midnight basic, Sun noon comparison]
Dependency: BE-01/02/03/04. Build a single page with free-text input, predefined demo scenarios, synthetic order context, three columns or tabs: Basic/OFF, RAG/OFF or MONITOR, RAG/ENFORCE. Same query, model/config as far as modes allow; show actual answers and timings. Display source references (document ID, version, section, excerpt), retrieved search results and unsupported/uncertain status. Search tab calls actual SEARCH/RAG endpoint; public web search optional and clearly separate. No external source overrides business policy. Render candidate response only in authorized operator panel; customer view only delivered answer. Guardrail checks: type, evidence, severity, decision, latency, incident ID. Show potential exposure vs actual loss, null as unknown. Provide separate fault-injection control labelled controlled test, independent of mode, not hidden. Handle all-valid answers without pretending baseline failed. Use progress states for each response, partial errors, retry, cancel, accessible keyboard, no duplicate submit. Acceptance: actual free-form response, real citation, same prompt comparison, actual fault trace, no fabricated live data; failed provider call displays error. Test policy example NC-1001 and legitimate warranty query.

### FE-03 — Voice Lab [P0 conditional; Sun 4 PM]
Dependency: BE-06 voice endpoint/provider account. Start UI early against agreed events. Use Vapi browser SDK compatible with existing stack; verify current provider docs/config and request access. `VAPI_PUBLIC_KEY` only as permitted, never private key. Start/stop call, microphone permission, connecting/live/disconnected states, audio activity, live transcript, error/retry, call duration, protected mode; link call session to incident records. Show approved response vs spoken confirmation distinctly if unknown. Do not include candidate text in TTS path. Obtain consent for optional recording; default no recording. Use synthetic demo only. Keep monitor/fault controls restricted and labelled. Browser fallback: feature-detect speech recognition and TTS, push-to-talk -> transcript -> same `/api/chat` with VOICE -> speak validated `response`. Do not label fallback as full duplex/phone. If unsupported, keep text input and recorded backup. Acceptance: actual mic interaction on presentation browser over HTTPS, backend trace correlated to call, only approved response spoken, disconnect and permission-denied recovery. No voice failure blocks core chat.

### FE-04 — Radar and incident explorer [P0; Sun 6 PM]
Dependency: BE-05 metrics/incidents. Single dashboard with counts by channel/origin/mode, allowed/blocked/corrected/escalated/delivered, violations, potential gross exposure and actual simulated losses separate, latency, recent incidents, real benchmark link. Poll every few seconds or existing realtime mechanism; stop polling when unmounted; no hardcoded values. Filter live vs injection vs seeded vs benchmark. Handle empty states. Detail drawer/page: trace ID, time, model, candidate, delivered response, checks, policy snapshot, order, delivery status, potential vs actual loss, evidence, link to claims if appropriate. Acceptance: new real test interaction appears without reload or with explicit refresh; values reconcile with server; duplicate records not counted; show unknown values honestly; blocked incident cannot initiate payable claim. Optional blast-radius panel only if BE supplies deduped grouping.

### FE-05 — Insurance and risk experience [P0 claim; P1 pricing; Sun 8 PM]
Dependency: BE-07. Extend existing quote/claim experience rather than new disconnected app. Show evidence-backed risk assessment, measured benchmark vs illustrative assumption, indicative premium if ready, explicit non-binding terms. Claim detail from historical synthetic delivered event: customer reliance/transaction timing, compensation, policy version, eligibility, deductible and remaining limit, deterministic reimbursement from BE, pending human review. UI does not compute or approve payouts independently. Missing evidence stays pending, blocked event cannot claim; prevent duplicate submit. Acceptance: seeded eligible scenario INR 15,000 - INR 2,000 = INR 13,000; incomplete case pending, denied case explanation, no real payment. Label ALL synthetic financial data and illustrative quote prominently.

### FE-06 — Evaluation Lab [P0; Mon 10 AM]
Dependency: BE-08 measured run. Show labelled case count, model/config, timestamp, baseline/RAG/protected correct answer rates, delivered violations, recall, false positives, escalations, latency and errors. Separate actual live benchmark from injected detector tests, show per-case expected/actual and evidence, denominator and unavailable metrics. If BE only exports results, import persisted versioned JSON through real endpoint or checked-in clearly labelled measured run, not fake numbers. Acceptance: figures match raw measured results; no all-refusals-as-correct; failure cases visible.

### FE-07 — Release quality and demo [P0; Mon afternoon]
Dependency: P0 integrated. Browser e2e on actual deployed build (existing Playwright if available). Verify responsive navigation, no console failures, loading/error/empty states, mic permissions, session reset, dashboard new record, evidence link, claim recommendation, benchmark and old `/pain`. Verify mobile at least basic layout. No new scope after Monday noon. Prepare 5-minute live demo with Shiva, rehearse twice, record real execution as backup; label controlled failures and seeded historical losses. Capture measured benchmark screenshots. Record actual URL and commit. Review partner's PRs and perform full release checklist in master.

## 4. Timeline and handoffs (IST targets)

| Gate | Your deliverable | Need from Shiva |
|---|---|---|
| Sat 5:45 PM | Audit, file ownership, fixture plan | Frozen API/schema |
| Sat 8 PM | Shell and client adapter | Provider/DB readiness |
| Sat 10 PM | Playground fixture ready | First real endpoint |
| Sat midnight | Real chat/search integrated | Persisted source/trace |
| Sun noon | Compare + guardrail details | Shield result, fault scenarios |
| Sun 4 PM | Browser voice or fallback | Vapi endpoint and IDs/events |
| Sun 6 PM | Dashboard/incident detail | Metrics and incident endpoints |
| Sun 8 PM | Claims/risk integration | Deterministic recommendation |
| Mon 10 AM | Measured eval UI | Real result run ID |
| Mon noon | Freeze | Freeze |
| Mon 4 PM | Full staged/prod browser smoke | Deployment readiness |
| Mon 8 PM | Rehearsed demo and backup | Technical walkthrough |
| Mon 11 PM | Joint sign-off | Joint sign-off |

Sync every 2-3 hours while awake. If BE endpoint slips, use labelled contract fixture in development only; focus core path. Cut public search, elaborate animation, document upload, extra routes and optional pricing before chat/guardrails/evidence/claim/eval. Rest in shifts. No promise of exact implementation speed.

## 5. Git and agent collaboration

Use task branches `feat/fe-01-shell`, `feat/fe-02-playground`, etc. One active owner per file. Merge latest develop before PR, partner review, no direct main/develop pushes or destructive resets. If contract mismatch, send actual request/response and proposed additive fix; agree before touching shared code. No frontend modifications to DB or business rules. Share build logs and PR URLs, not credentials. Worktree example in master. Only authorized human deploys. At closure ensure all accepted changes merged, clean tree, tag from reviewed main and document limitations.

## 6. Paste into OpenCode (start one task at a time)

> Act as Staff Frontend Engineer and Product Designer for InsurAI. Read AGENTS.md and PRIYAVART.md, actual repository, frozen contracts, decisions and my progress. Inspect git status and owned paths. Start with FE-01 only after joint foundation approval. For each task, plan, implement only assigned files, reuse current stack, use typed contract fixtures during development and real API for live mode, add loading/error/empty states, run relevant tests/typecheck/lint/build and report actual outputs. Do not touch Shiva-owned files, shared types, dependencies or deploy config without approval. Preserve existing journey. Never fake live responses, evidence, financial savings or benchmark metrics. Record task status in docs/progress/priyavart.md and hand off exact PR/files/endpoint blockers. Stop after assigned task.

Review prompt: inspect my diff against FE task acceptance and master; report P0/P1/P2 with file/line, reproduction, impact, fix; no edits. Check real-vs-fixture, exposure labels, accessibility, session/voice cleanup, API drift and existing journeys.

## 7. Personal checklist

- [ ] Joint audit and frozen ownership/contracts
- [ ] FE-01 shell/client and existing route regression
- [ ] FE-02 real chat/search and comparison, actual fault display
- [ ] FE-03 actual browser voice or honestly labelled fallback
- [ ] FE-04 persistent dashboard and incident explorer
- [ ] FE-05 simulated evidence-backed claims and risk if ready
- [ ] FE-06 measured benchmark
- [ ] FE-07 deploy smoke, demo, backup, partner review
- [ ] Joint main merge/tag/closure checklist

Progress template: `Task | owner | status | branch/PR/SHA | changed files | exact tests/results | API handoff | blockers | next task`. Assumptions: existing architecture and UI not inspected here; adapt to audit. All fixture names/routes are proposals until frozen.
