# Foundation decisions and ownership

The user approved the audit plan on 2026-12-05. This document records the local foundation; implementation, provider access, private migration, GitHub protections and deployment are still outstanding. All owners must review the contract PR before dependent changes.

## Architecture decisions

1. Retain the current Next.js app, npm, and existing routes; no framework migration. New server routes use `/api/insurai/` so legacy `/api/claims` is unchanged. The `/v1/chat/completions` Vapi path is conditional on verified provider requirements.
2. New engine uses PostgreSQL where available; legacy SQLite remains separate initially. No conversion or deletion of existing data. SQL migrations are Shiva-only, versioned, non-destructive; backup before production changes.
3. One server-side engine with keyword retrieval first; buffer full candidate, validate against applicable evidence and rules, persist, then return safe text. Unknown/conflicting evidence, provider/verification failure, or mandatory persistence failure must fail closed. Never send candidate to voice.
4. New IDs are UUIDs; `NC-1001` is a separate business order reference. New monetary amounts are integer paise; old whole-rupee fields are not reinterpreted. UTC ISO timestamps; null means unknown.
5. Enforced mode is default; OFF, MONITOR and controlled fault injection require authenticated synthetic operator access. Explicitly label LIVE, FAULT_INJECTION, SEEDED_HISTORICAL and BENCHMARK. A seeded delivered historical claim, never a prevented event, demonstrates the ₹13,000 simulated recommendation.
6. Browser voice is conditional; if Vapi is blocked, a labelled browser speech fallback uses the same protected engine. No phone provision or real payments.
7. `src/contracts/` and fixtures are shared design contracts, not an implementation. Any revision requires partner review and a compatibility plan. Runtime schema validation and authorization are required before APIs ship.

## File ownership

| Owner | Paths |
|---|---|
| Priyavart | New `src/app/playground/`, `voice/`, `radar/`, `insurance/`, `evaluations/`; `src/components/insurai/`; `src/lib/insurai-client/`; UI tests; existing UI/pages/styles when changes are agreed; `docs/progress/priyavart.md`. |
| Shiva | `src/app/api/insurai/`; `src/server/insurai/`; `src/db/insurai/`, migrations and seeds; backend tests; existing API/engine/store when changes are agreed; `docs/progress/shiva.md`. |
| Shared, one writer per change | `src/contracts/`, root manifests and lockfile, root configs, CI, deployment, architecture/contracts/schema/decision docs, `src/components/Shell.tsx`, `src/app/layout.tsx`, global navigation/styles crossing boundaries. Assign a writer before editing. |

No owner modifies the other's files without permission. Review partner PRs. Coordinate any dependency with one writer and regenerate the lockfile with npm. The foundation writer owns shared files until merged; no concurrent edits.

## Open gates

- Both `priyavart705/insurai` and `priyavart705/insureai-v2` were public at audit. The latter only contained its initial README commit. Confirm approved private destination, rights to source and history, and method of preserving the unrelated destination commit. Audit history for secrets before any push; do not rewrite history or force push. User approval of the plan is not proof of third-party authorization or that the repository is private.
- Both developers' repo, Render and provider access; actual deployed SHA/source/branch, DB durability, backup, rollback and staging remain unverified.
- Select and validate a real runtime model and provider/data-handling approval; coding agent access is not provider entitlement. Vapi and Supabase credentials/permissions unverified.
- Select/implement access-control boundary and rate limits for **both** legacy and new endpoints before public exposure; existing routes are unauthenticated. Do not break the authorized old demo.
- Existing lint fails; agree a small Priyavart-owned regression-safe fix before requiring lint in CI. Do not hide it or claim green.

## Dependencies and handoffs

Foundation/contracts → Priyavart FE-01 fixture shell in parallel with Shiva BE-01 DB/provider and BE-02 knowledge → BE-03 real chat/search + persisted trace → BE-04 shield → BE-05 incident/dashboard → BE-07 evidence-based claim and BE-08 measured evaluation. Voice depends on provider access and the protected pipeline, with browser fallback. Sync every 2–3 hours while awake. Handoff task ID, branch/PR/SHA, exact endpoints and sample payload, checks, blockers and next task. Cut optional features first; freeze Monday noon IST.

## Git

After private destination and authorized migration are confirmed, preserve source history and the destination's independent README commit without force-push; agree a safe import/merge before executing. Protect `main` and `develop`, use small task branches/PRs and partner review. If protection unavailable, enforce manually. Staging follows `develop`, release follows reviewed `main` only after Render mapping is verified. Worktrees are separate per concurrent task. No autonomous push, deploy, tag, credential provisioning or destructive Git operation.
