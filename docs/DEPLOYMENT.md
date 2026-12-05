# Deployment and access — pending verification

No deployment was made during this integration. The current public Render `/pain` responded during audit; its service source, commit, runtime, permissions, disk, environment and rollback remain unverified. Do not replace it until authorized and a new release passes smoke tests.

## Local commands

Use Node `>=22.16.0` and npm: `npm ci`, `npm test`, `npm run build`, `npm run dev` (or `npm start` after build). Frontend contract checks: `npx tsx --test src/lib/insurai-client/api.test.ts src/contracts/fixtures/contracts.test.ts`. Type-check with `npx tsc --noEmit --incremental false` after Next has generated route types. Full `npm run lint` has three known legacy errors and two warnings. After building, `node scripts/test-legacy-journey.mjs` creates a temporary synthetic SQLite book; this is API-level, not browser E2E. Set `INSURAI_TEST_TEMP_DIR` to an approved writable temporary parent when needed.

`npm run reset` deletes `data/insurai.sqlite`; `npm run show` also kills port 3000. Do not use on shared/deployed data or processes.

`npm run db:migrate` and `npm run db:seed` require an approved `DATABASE_URL`; Shiva reports successful tests in isolated local PostgreSQL only. Review migrations and back up before using any existing database. An approved OpenAI-compatible service needs server-only `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`; `npm run llm:smoke` sends a synthetic request, but no real provider has been verified. `tsx` scripts read process environment, not automatically Next's `.env.local`. Never print or commit credentials. `/health` tests database reachability and provider configuration, not actual model connectivity or schema correctness.

## Before staging / release

Confirm an approved private repo, both owners' access and Render source/branch/SHA, staging, backup and rollback. Verify persistent PostgreSQL and model provider connectivity/data handling from the deployment. Implement/test authorization and rate limiting for both legacy and new APIs. Confirm API compatibility and run real protected chat/search, evidence, trace after restart, simulated claim, benchmark, voice fallback, and legacy browser regression. Record actual URLs, deployed SHA, migration/model/config versions and rollback. Only an authorized human deploys.

Full historical versions are retained under `integration-proposals/`.
