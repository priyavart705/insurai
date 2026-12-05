# Decisions and ownership — joint review draft

**Status:** The user confirmed both owners approve the foundation contracts and ownership map, and approved an OpenAI-compatible LLM adapter and PostgreSQL as the provider approach. Specific provider account, model, connectivity, authentication details and deployment remain unverified. The initial review is not a claim that all endpoint schemas are complete or implemented. No production deployment or push is authorized by this document.

## Decisions pending

1. Confirm Render's connected source, deployed SHA, environment, persistent storage, access and rollback. Keep the existing deployment untouched until a replacement is verified.
2. Agree how the root `AGENTS.md` and new owner files supersede the older frozen PRD and handoff. Keep historical documents; do not silently rewrite their claims. Resolve the existing Monday-noon vs legacy 5pm freeze and actual submission deadline jointly.
3. Implement the approved separate NovaCart synthetic scenario, not a rewrite of the legacy scripted shoe journey. Clearly label both insurance and historical loss as simulations.
4. Select and verify the concrete PostgreSQL and model accounts, migration/backup plan, runtime access and demo authentication. Keep old SQLite behavior until legacy compatibility is verified.
5. Fill in remaining endpoint details and test the compatibility rule: existing `/api/claims`, `/api/quotes`, `/api/book` and `/api/events/**` stay unchanged; new claims use `/api/insurance/claims/**`.
6. Agree the 15-case minimum benchmark, an actual release schedule and shifts; drop public web search, upload UI, advanced embeddings, telephony and pricing first.

## Proposed file ownership

| Owner | Paths / responsibility |
|---|---|
| Priyavart | `src/app/**` except `src/app/api/**`; `src/components/**`; `src/app/globals.css`; new `src/client/**`; browser voice/UI fixtures and UI tests; `docs/progress/priyavart.md`. Preserve the existing journey. |
| Shiva | `src/app/api/**`; new `src/server/**`; `src/db/**`; `src/engine/**`; migrations, seed, evaluation and server tests; `docs/progress/shiva.md`. Only Shiva edits migrations. |
| Joint; one designated writer per change | `src/contracts/**`, shared contract fixtures, `src/lib/**` used by both, API/schema docs, root briefs, package manifests and lockfile, root config, CI, deployment config and navigation crossing boundaries. Coordinate and obtain both approvals before changes. |

For new tests, place backend tests beside owned backend code or under a Shiva-owned server-test directory; place frontend tests beside owned UI code or under a Priyavart-owned UI-test directory. Each session handles one task ID and one worktree. Shared contract fixes require a separate compatibility PR.

## Git and release

The approved foundation and initial BE-01 work are uncommitted in `~/Desktop/insurai` on local `main` at `6869288`; they are not yet on GitHub. A separate older checkout has uncommitted edits that are not included and need owner review. Before creating branches, confirm repository permissions and decide the approved foundation baseline. Use reviewed `develop` integration and `main` release, task-specific branches/worktrees, partner review and applicable checks. No force-push, direct release commits, destructive resets, autonomous pushes or deployments. Protect branches where possible; otherwise enforce manually. Staging follows `develop`; production follows reviewed `main` only after human approval. Do not remove worktrees containing work.

Before release: test `/pain` and legacy journey; live model and citations; enforcement and failure paths; persisted trace after restart; labelled historical claim; actual benchmark; voice or documented fallback. Record deployed SHA, migrations, model/config, evaluation run, limitations and rollback. Both sign off.
