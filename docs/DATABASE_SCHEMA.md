# Database schema — foundation and proposals

The implemented initial PostgreSQL migration is `src/db/migrations/001_foundation.sql`, with runner `src/db/migrate.ts` and insert-only synthetic seed `src/db/seed.ts`. They use `insurai_demo` and do not alter legacy SQLite. Shiva reports tests against isolated local PostgreSQL 16.16, including repeated migrate/seed and restart/readback; hosted compatibility, backup and deployment remain unverified. Never migrate a shared database without authorization, backup and review.

Implemented tables: organizations, agents, documents, document chunks, orders, conversations, interactions, guardrail checks and incidents. Seed includes three synthetic NovaCart policy/order scenarios (NC-1001, NC-1002 and NC-1003). It does **not** seed a historical delivered claim. Compensation, insurance policies, claims, claim evidence, evaluations and persistent idempotency are not yet implemented.

The proposals use organization-scoped UUIDs, UTC timestamps, integer INR paise, evidence snapshots, nullable unknowns, transactional idempotency and versioned migrations. The separate historical example requires a delivered incident, policy, reliance and simulated compensation evidence; ₹15,000 loss less ₹2,000 deductible gives a ₹13,000 recommendation only if coverage and limit requirements are met. Human review is mandatory; there is no real payment. The exact new schema and constraints require joint review; Shiva owns migrations.

Both full proposals are retained in `integration-proposals/priyavart/DATABASE_SCHEMA.md` and `integration-proposals/shiva/DATABASE_SCHEMA.md`.
