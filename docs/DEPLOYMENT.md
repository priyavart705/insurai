# Deployment and operations

## Current facts

The public `https://insurai-os7n.onrender.com/pain` returned HTTP 200 on 2026-12-05. Its actual Render service repository, branch, commit, plan, env, disk and deployment configuration are **not verified**. No deployment manifest or CI workflow is checked in. Existing `docs/JUDGE-QA.md` warns the old Render book is wiped on restart; confirm the actual service before relying on it. Do not change or replace the old deployment until a new one is verified and authorized.

## Local baseline

Node >=22.16 per `package.json`; use a compatible installed Node and npm. From repo root: `npm ci`, `npm test`, `npx tsc --noEmit --incremental false`, `npm run lint`, `npm run build`, `npm run dev` (or `npm run start` after a build). After building, `node scripts/test-legacy-journey.mjs` starts a temporary production server and synthetic SQLite database outside the repository; it tests API-level legacy behavior, not the browser. Set `INSURAI_TEST_TEMP_DIR` to an approved writable temporary parent if needed. The audit used `npm ci --ignore-scripts --no-audit --no-fund` in an isolated source copy; ESLint peer warnings occurred. Existing lint currently fails; see `ARCHITECTURE.md`.

`npm run reset` deletes `data/insurai.sqlite`. `npm run show` kills anything listening on port 3000 and deletes that same database. Neither is a safe deploy, migration, or production reset command. Back up data and get human approval before any destructive action.

## Before first staging deployment

1. Verify approved private repo, both collaborators, Render service owner and exact repo/branch connection. Configure a separate staging service for `develop` and reviewed release `main` only when approved; do not auto-deploy feature branches.
2. Provision approved persistent PostgreSQL and verify backup/restore. Legacy SQLite remains separate; do not assume local disk survives restarts. Migration/seed commands are **not implemented** and must be documented after Shiva adds them. Never seed by deleting existing data.
3. Set only necessary blank-placeholder names from `.env.example` via approved secret storage; none are implemented merely by being listed. Confirm provider model ID, auth, quota, data handling, HTTPS reachability from Render, timeouts and actual generation. Do not expose private values in browser bundles, logs, docs, screenshots or Git.
4. Implement and test demo authentication, authorization and rate limiting across both legacy and extension APIs. Confirm webhook auth and replay protection if voice is used. Public demo should not expose OFF/MONITOR/fault controls.
5. Record actual build/start, runtime version, migration/seed, readiness commands, staging URL, release URL, deployed SHA, provider/config IDs, backup and rollback procedure here once verified. Render typically can run `npm ci`, `npm run build`, `npm run start`, but actual configured commands are unknown.
6. Smoke test source citations, fail-closed paths, trace after restart, dashboard, historical simulated claim, benchmark, conditional voice, and the original `/pain` and shop path. Document exact outputs. Test cold start and laptop/browser HTTPS microphone access.

No staging or release URL for the extension, rollback procedure, migration version or live provider verification is available yet. Only an authorized human deploys or changes provider settings.
