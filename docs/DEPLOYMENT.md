# Deployment and access — pending verification

No deployment was made as part of foundation. The current Render service at `https://insurai-os7n.onrender.com/pain` responded with the opening page on 5 December 2026; its connected repository, commit, build/start commands, environment, database/storage, plan, permissions and rollback are **not verified**. Do not replace or modify it until authorized and a new release has passed smoke tests.

## Local commands observed at audited remote main

- Node: `>=22.16.0` according to `package.json`; tested with Node v26.3.0 / npm 11.16.0.
- Install: `npm ci` (audit clone used `npm ci --no-audit --no-fund`, with peer dependency warnings).
- Start development: `npm run dev`; production: `npm run build` then `npm start`.
- Checks: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- Existing `npm run reset` removes `data/insurai.sqlite`; `npm run show` additionally kills processes on port 3000. **Do not run against shared/deployed state.**
- PostgreSQL commands exist: `npm run db:migrate` then `npm run db:seed`. They require `DATABASE_URL` in the process environment. Both ran successfully twice against isolated local PostgreSQL 16.16, including a database restart/readback; they have **not** been tested against the intended hosted database. Never target an existing service without approved backup and migration review. The migration runner applies versioned SQL transactionally with checksums; the seed is synthetic and insert-only. Legacy SQLite remains unchanged.
- With an approved OpenAI-compatible provider, `LLM_BASE_URL` is the API base (for example, an approved HTTPS URL ending in `/v1`), `LLM_API_KEY` and `LLM_MODEL` are server-only. `npm run llm:smoke` sends a minimal synthetic request and prints status/latency/token counts only. It has not been run against a real provider. The adapter returns an **unvalidated candidate**, not a customer answer.
- `tsx` scripts read process environment; they do not load Next.js `.env.local` automatically. For local use, configure variables through an approved shell or use `node --env-file=.env.local --import tsx src/db/migrate.ts` (likewise `src/db/seed.ts` or `src/server/llm/smoke.ts`); never print or commit that file. No staging URL or deploy command has been verified.

## Required access and checks

1. Confirm both owners' GitHub and Render permissions and connected repository/branch/SHA; establish approved staging and production branch policies, backup and rollback.
2. Secure approved synthetic-only demo authentication and rate limits. Keep provider keys server-side; never commit or send credentials in chat. Review client bundles and logs before release.
3. Verify a persistent approved PostgreSQL database and backup/restore. Confirm legacy SQLite compatibility and Render disk behavior before changing data. Ephemeral filesystem is not a persistence guarantee.
4. From the deployed runtime, verify approved model endpoint, model ID, API access, timeout, quota and data-handling approval. OpenCode model access does not grant runtime entitlement. Verify structured output separately.
5. Verify HTTPS, browser mic permission and Vapi custom-LLM/webhook capabilities if used; use browser speech fallback if provider is blocked. Do not provision real phone calls.
6. Record actual environment variable names and the secret manager, migration/seed commands, health checks, staging/release URLs, deployed SHA, model/config and rollback steps after implementation. `.env.example` is only a list of proposed blank placeholders, not evidence that integrations exist.

Release smoke: old `/pain` journey; real protected response and valid citations; controlled fault; trace survives restart; incident and historical simulated claim; real benchmark; voice/fallback. Mark every unverified item and get both owners' sign-off. Deploy and tag only with human approval.
