# Architecture audit and foundation proposal

**Status: draft for joint review, 5 December 2026.** No contracts, ownership map, provider, database or deployment choice is frozen until both owners approve. This report describes the audited source; it is not a claim that production matches it.

## Repository and baseline

- Working repository selected by the user: `https://github.com/priyavart705/insurai`. Audited remote `main` at `6869288d9d9f991698a7c86776ec119265d04f69`.
- The previously inspected working checkout at `63729ad` has an edited `src/app/shop/page.tsx` and untracked `docs/SPEAKER.md` and `docs/klaimee-agent-incident-loop-prd.md`. Preserve these; reconcile with newer remote changes with their owner. Do not reset or overwrite them.
- The supplied `insureai-v2` remote was separately checked: its `main` contained only a README at `fbe7f2a`. Do not treat it as an app source or change remotes.
- Live `https://insurai-os7n.onrender.com/pain` returned HTTP 200 and displayed its opening screen. Render's connected repo, branch and exact deployed commit are **unverified**.
- Fresh clone on Node v26.3.0 / npm 11.16.0: `npm ci --no-audit --no-fund` passed with ESLint peer warnings; `npm test` passed 11 tests; `npm run build` passed; `npx tsc --noEmit` passed; `npm run lint` failed with three errors in `src/app/shop/page.tsx`, `src/components/ShopThread.tsx`, `src/components/Stage.tsx` and two warnings. Tests cover the deterministic engine, not an end-to-end deployed journey.

## Current system

One Next.js 16.5 App Router app, React 19, TypeScript, Tailwind 4, npm lockfile; Node `>=22.16.0` declared. Next route handlers call server-side TypeScript and `node:sqlite`. No model, PostgreSQL, vector search, voice, benchmark service or external commerce connector is present. `next/font/google` is used at build time; outbound network availability during deployment is unverified.

| Area | Existing paths / behavior |
|---|---|
| Journey | `/pain` and `/bring` use `src/components/Stage.tsx`; the tour proceeds to `/shop`, `/claims/[id]`, `/cover`, `/book`, `/connect`. Other routes: `/`, `/business`, `/claims/new`, `/guide`, `/install`, `/story`, `/why`. |
| UI | `Stage`, `Tour`, `ShopThread`, `ClaimStage`, `Shell`, `PolicySheet` and `globals.css`. Shop conversation is scripted; order and refund are synthetic. |
| APIs | `GET/POST /api/quotes`; `POST /api/claims`; `GET /api/claims/[id]`; `GET /api/book`; `GET /api/events`; `POST /api/events/bot`, `/order`, `/refund`. |
| Data | `src/db/store.ts` creates local `data/insurai.sqlite`: `quotes`, `claims`, `bot_events`, `order_events`, `refund_events`. SQLite persistence on Render has not been verified. IDs and whole-rupee amounts are legacy formats. |
| Rules | `src/engine/cases.ts`, `decide.ts`, `rca.ts`: scripted cases, narrow deterministic refund decision, evidence and fix notice. `src/engine/decide.test.ts` tests these cases. Reuse the pattern and preserve legacy semantics, not as a general grounding engine. |
| Delivery | No checked-in Render blueprint or CI found. `npm run reset` deletes local SQLite; `npm run show` additionally kills port 3000. Neither is a safe shared/deployed reset procedure. |

## Limitations relevant to the new brief

- Existing route handlers have no demonstrated authentication or rate limiting; inputs and timestamps require stronger validation before accepting external or real data. Do not accept real customer data.
- Existing claim deduplication is check-then-insert, not a transaction; aggregate remaining is not calculated from prior payouts. Event joining, policy versioning, timing and evidence of reliance are insufficient for the proposed assessment.
- The shop sends bot events asynchronously and suppresses errors; order/refund responses are not checked for HTTP success. A complete browser regression test is still needed.
- The legacy scenario uses a ₹1,899 simulated loss and ₹500 deductible; the new NovaCart scenario proposes ₹15,000 and ₹2,000. Keep separate and explicitly simulated. Existing historical/UI wording must not imply actual insurer issuance or payments.
- `docs/PRD.md`, `docs/FREEZE.md`, `docs/TEAM.md`, and `docs/SHIVA.md` describe a frozen scripted project and ownership different from the attached master. Resolve precedence jointly; preserve those files until agreed.

## Proposed approach

Keep the existing monolith and routes, and add a separately namespaced NovaCart path. Chat, search and conditional browser voice call one server-side engine: authorize and validate → retrieve versioned authority → generate candidate → enforce checks → persist trace → return only approved text. In ENFORCE, buffer before output and fail closed when validation or required audit persistence fails. Distinguish LIVE, FAULT_INJECTION, SEEDED_HISTORICAL and BENCHMARK.

Use keyword retrieval first and proposed PostgreSQL persistence, subject to account approval and connectivity. Keep legacy SQLite intact until its existing data, Render storage and compatibility plan are verified. No vector database, external web search, telephony, SDK or framework migration on the critical path.

See `docs/DECISIONS.md` for draft ownership and release gates; `docs/API_CONTRACTS.md` and `docs/DATABASE_SCHEMA.md` are proposals, not implemented interfaces.
