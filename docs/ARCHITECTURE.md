# Architecture and integration status

The original audited baseline was `6869288`; Shiva's backend foundation was committed at `ebe91df` and Priyavart's frontend at `e97acda`. Their original audit documents are preserved in `integration-proposals/priyavart/ARCHITECTURE.md` and `integration-proposals/shiva/ARCHITECTURE.md`. They describe historical observations, not a verified deployed commit.

## Current code

- Next.js 16.5 App Router monolith, React 19, TypeScript, Tailwind, npm; Node `>=22.16.0`. `next/font/google` requires build-time font access.
- Legacy scripted Puma journey uses SQLite (`src/db/store.ts`), whole rupees, and the existing `/pain`, `/shop`, `/claims`, `/book` and other routes. It is preserved, not a general-purpose insured claims engine.
- New frontend routes `/playground`, `/voice`, `/radar`, `/insurance`, `/evaluations`, shared components and typed client are present. The client uses proposed `/api/insurai/...` routes; no live mock fallback.
- Shiva's server adds an OpenAI-compatible candidate adapter, PostgreSQL access, `insurai_demo` migration, synthetic policy/order seed and `/health`. It has no authenticated chat/search API, retrieval, shield, historical claims or evaluation endpoint yet. The model adapter produces **unvalidated candidates**, not customer answers.
- PostgreSQL migrations/seeds were tested locally by Shiva, not against an approved hosted database. No real provider generation or deployed extension has been verified. Existing public Render `/pain` responded during the audit; service source, commit, persistence and deployment configuration remain unverified.

The independently written API paths differ; see `API_CONTRACTS.md`. Preserve legacy SQLite semantics while agreeing new contracts before backend integration. The remote was public at last check; private team repository, account access, production authorization, secrets, persistence and rollback remain unverified.

## Legacy risks and verification

Legacy APIs lack demonstrated authentication; the case-ID claim path lacks refund evidence, quote state is mutable, deduplication is non-atomic, and aggregate capacity isn't reduced. Shop event writes can fail silently. Legacy UI may imply real payment or coverage. Do not use legacy prototype rules as the new security or insurance engine. `/data` persistence on Render is not confirmed. `npm run reset` deletes the SQLite book; `npm run show` also kills port 3000. Never run these against shared or deployed state.

An isolated combined source copy passed `npm test` (16 legacy/provider tests), frontend/fixture tests (5), production build, TypeScript after build, and API-level legacy regression. Lint still has the baseline three legacy errors and two warnings. Provider tests use a fake transport. This is not live end-to-end, database restart, microphone or deployed verification.
