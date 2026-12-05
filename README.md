# InsurAI

ACKO cover for a chatbot promise the brand did not make. Ackathon prototype.

The existing scripted demonstration is described in `docs/PRD.md`, `docs/FREEZE.md` and `docs/HOW-IT-WORKS.md`. Those documents describe the previous scope and remain historical for the new InsurAI extension. The current master brief is `AGENTS.md`; the joint foundation and outstanding decisions are in `docs/ARCHITECTURE.md` and `docs/DECISIONS.md`. The new API contracts are design contracts, not implemented endpoints yet.

## Foundation review in progress

The new joint brief is `AGENTS.md`, with owner briefs `PRIYAVART.md` and `SHIVA.md`. The user confirmed joint approval of the new foundation and ownership; the older closed-spec/freeze documents above remain as historical context and conflict with the new scope. Review `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/API_CONTRACTS.md`, `docs/DATABASE_SCHEMA.md`, and `docs/DEPLOYMENT.md`. Most new endpoints and deployment are not yet implemented or verified.

Quickstart for the existing app: use the Node version declared in `package.json`, run `npm ci`, then `npm run dev`. Existing verification commands and baseline caveats are in `docs/ARCHITECTURE.md`. Do not run the destructive reset/show commands below on shared or deployed data.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For the new foundation, see `docs/API_CONTRACTS.md`, `docs/DATABASE_SCHEMA.md`, and `docs/DEPLOYMENT.md`. The proposed API paths require joint reconciliation. An initial provider adapter and database foundation exist, but the new interaction APIs are not yet built and provider/hosted DB access is unverified. Checks: `npm test`, `npx tsx --test src/lib/insurai-client/api.test.ts src/contracts/fixtures/contracts.test.ts`, `npx tsc --noEmit --incremental false`, `npm run lint`, and `npm run build`. After building, `node scripts/test-legacy-journey.mjs` runs an isolated API regression without deleting the local book. A full browser end-to-end test remains necessary. Baseline lint failures are recorded in `docs/ARCHITECTURE.md`.

Demo path: `/pain` → arrow → `/bring` → See it → Send the lines already in the box → Place order → Send this chat to ACKO. The promise line must stay `If the size is off, we'll refund you fully.`

Before the show, reset the book:

```bash
npm run reset
```

Then start the server again. `npm test` checks the eleven claim decisions. `npm run build` must stay green.

## Show-day runbook

The instructions below describe the original scripted demonstration, not the new AI extension. **Both commands below delete the local SQLite book; `show` also kills the process listening on port 3000. Do not run them against data or processes you need to preserve.**

1. `npm run show`. That kills port 3000, clears the book, and starts the server.
2. Fullscreen the browser at http://localhost:3000/pain. Arrow to the shop. The corner card is the tour.
3. Wifi off. Send the lines already in the box, then order, then send to ACKO. Script: `docs/SPEAKER.md`. Judge answers: `docs/JUDGE-QA.md`.
4. If anything looks wrong: `npm run reset`, restart the server, run the opener once. A stale server is the usual cause, not a broken product.
5. Backup video is on a phone. Play it if the live path stalls.
