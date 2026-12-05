# Architecture and baseline audit

Audit of local `main` at `6869288d9d9f991698a7c86776ec119265d04f69` on 2026-12-05. The new extension is planned, not yet implemented. Recheck the actual deployed SHA before release.

## Existing application

One Next.js 16.5 App Router app, React 19.3, TypeScript, Tailwind 4 and npm. Node `>=22.16.0` is declared; local checks used Node 26.7. `next.config.ts` enables Cache Components and partial prefetching. `next/font/google` needs build-time font access. Read installed Next.js documentation before changing Next code.

Pages: `/`, `/pain`, `/bring`, `/why`, `/story`, `/install`, `/business`, `/guide`, `/shop`, `/cover`, `/book`, `/connect`, `/claims/new`, `/claims/[id]`. `Stage`, `ShopThread`, `ClaimStage`, `Shell`, `Tour`, `PolicySheet` and `Desk` implement the presentation, scripted shop and insurance evidence journey. The `/pain` public Render URL returned HTTP 200 and the expected opening screen, but its service source, SHA and configuration remain unverified.

Legacy API: `GET/POST /api/quotes`, `POST /api/claims`, `GET /api/claims/[id]`, `GET /api/book`, `GET /api/events`, and `POST /api/events/{bot,order,refund}`. `src/db/store.ts` uses `node:sqlite`, creates/updates tables on open and seeds `data/insurai.sqlite`. `src/engine/cases.ts` provides scripted Puma data; `decide.ts` uses regex/pure rules; `rca.ts` creates explanatory text. No real LLM is used. The order path requires a matching simulated refund; the case-ID path does not. The old engine uses whole rupees, hardcoded IDs and policy assumptions, and is not the new claims implementation.

## Verified baseline

- `npm test`: 11 legacy engine tests passed.
- `npx tsc --noEmit --incremental false`: passed.
- `npm run lint`: failed with three existing errors in `src/app/shop/page.tsx:64`, `src/components/ShopThread.tsx:83` and `src/components/Stage.tsx:28`; two warnings.
- In an isolated source copy: `npm ci --ignore-scripts --no-audit --no-fund` completed with ESLint peer dependency warnings; `npm run build` passed.
- Isolated production API replay: synthetic order/refund/claim produced INR 1,899 loss, INR 1,399 decision, promise `m3`; repeat returned existing claim. Browser navigation and claim screen were checked using that pre-existing replay; a fresh complete browser E2E is still required.

## Limitations to preserve or isolate

Legacy data uses an ephemeral local SQLite path unless deployment supplies persistence; `docs/JUDGE-QA.md` warns Render restart wipes it. The existing event writes can fail without visible feedback; the case-ID path lacks a compensation requirement; quote policy can be overwritten; legacy aggregate capacity is not decremented; checks/insertion do not establish concurrency-safe idempotency. Several UI claims use language stronger than a simulated non-binding recommendation. No production auth, rate limit, versioned migrations, real model, citations, guardrails, telemetry, benchmark, provider or voice integration is present. Preserve functionality while treating these as demo limitations, not building upon them as security or coverage guarantees.

`npm run reset` deletes the local book; `npm run show` kills port 3000 and deletes the book. Never run either during auditing, against real data, or on a shared deployment. Existing `docs/PRD.md` and `docs/FREEZE.md` describe the earlier scope and remain historical for this extension.

## Extension architecture

One same-origin Next.js monolith: authenticated synthetic UI → validated namespaced route → retrieval and synthetic order authorization → real candidate → deterministic and grounding checks → transactional PostgreSQL trace/evidence → approved response. A failure in mandatory verification or persistence fails closed. Start with keyword retrieval; no vector service is required. Browser voice is conditional and must use the same pipeline. Details, ownership and exclusions: `DECISIONS.md`, `API_CONTRACTS.md`, `DATABASE_SCHEMA.md`.

External dependencies to verify early: approved private GitHub repo and collaborator access; Render source/branch/runtime/deploy/rollback; persistent PostgreSQL and backup; authorized LLM endpoint, model, quotas, connectivity and data handling; Vapi account/auth/protocol or browser fallback. No secrets or real customer data in Git.
