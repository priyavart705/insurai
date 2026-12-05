# InsurAI

ACKO cover for a chatbot promise the brand did not make. Ackathon prototype.

Closed spec: `docs/PRD.md`. Development is frozen: `docs/FREEZE.md`. New to the repo? Read `docs/HOW-IT-WORKS.md` first.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Demo path: `/pain` → arrow → `/bring` → See it → Send the lines already in the box → Place order → Send this chat to ACKO. The promise line must stay `If the size is off, we'll refund you fully.`

Before the show, reset the book:

```bash
npm run reset
```

Then start the server again. `npm test` checks the eleven claim decisions. `npm run build` must stay green.

## Show-day runbook

Development is frozen. Sunday is rehearsal only.

1. `npm run show`. That kills port 3000, clears the book, and starts the server.
2. Fullscreen the browser at http://localhost:3000/pain. Arrow to the shop. The corner card is the tour.
3. Wifi off. Send the lines already in the box, then order, then send to ACKO. Script: `docs/SPEAKER.md`. Judge answers: `docs/JUDGE-QA.md`.
4. If anything looks wrong: `npm run reset`, restart the server, run the opener once. A stale server is the usual cause, not a broken product.
5. Backup video is on a phone. Play it if the live path stalls.
