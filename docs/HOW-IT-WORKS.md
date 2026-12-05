# How the whole thing works

Read this once. You do not need the code to present. You need this story.

## The product in one sentence

InsurAI is yearly cover from ACKO for a brand whose **chatbot** makes a promise the brand never allowed. ACKO pays that loss only when the proof lines up — and refuses to pay the same mistake twice until the brand fixes the bot.

## The 30-second story (say this to a judge)

Air Canada's chatbot promised a discount the airline never approved. A tribunal made the airline pay (2024 BCCRT 149). That is the type of problem, not this shop. A shop bot can say "we'll refund you fully", the shopper orders, and the brand may have to refund him. Cyber insurance covers break-ins. Tech E&O covers bugs a human shipped. Those policies and the vendor contract may leave this gap. InsurAI is cover for that gap.

## Who pays whom (the money, in order)

1. **Puma pays ACKO ₹1,00,000 once a year.** That is the premium. It is not a refund, it is the price of cover.
2. **A shopper buys Puma Smash 3.0 for ₹1,899** on the demo store, four minutes after the bot promised "full refund if the size is off". He was about to leave. The promise is what made him order.
3. **Three days later the size pinched.** He asked. Puma refunded ₹1,899. That refund is the loss. On the demo it is simulated, and it is on the receipt before the claim is sent.
4. **ACKO pays Puma ₹1,399.** The first ₹500 stays with Puma — the deductible — so the brand still feels the mistake. No refund on file, no pay.
5. **ACKO sends a fix notice:** stop the bot offering refunds. Same mistake again with unchanged rules → declined.

Premium ≠ refund. Loss = the refund the brand already paid, not the order by itself. Keep those two numbers separate.

## How the app decides (the brain)

Three lines must match. If one is missing, it does not pay.

1. **The bot line.** A specific refund promise ("refund you fully"), tagged as the bot. A human saying it → declined. Vague ("we'll make it right") → a reviewer decides.
2. **The frozen rule.** The policy text saved at quote time: final sale, no refunds. The bot broke it.
3. **The order after.** Same item, placed 0–24 hours after the promise.

Also: this chat not claimed before, this order not claimed before, and this cause not already paid while the bot rules stayed unchanged. Pay = the smaller of (loss − ₹500), the ₹25,000 incident cap, and what's left of the ₹10 lakh year cap.

## The five cases (all already built and tested)

| Click | Result | One-line reason |
|---|---|---|
| Wrong-size refund | **Pay ₹1,399** | Bot promised, rule broken, order 4 minutes later. |
| Delivery question | Decline ₹0 | The bot did not cause this order. |
| "We'll make it right" | Review — | Not a specific promise. A person decides. |
| Teammate promised it | Decline ₹0 | InsurAI covers the bot only. |
| Same promise again | Decline ₹0 | Rules unchanged. Fix it the first time. |

## The demo click path (wifi off)

1. `/pain` → arrow through the hole → `/bring` → **See it**. The name is not on screen until `/bring`.
2. `/shop` → **Send** the line already in the box. His line goes right, the bot answers left. **Send** again. The black refund line is the bot. **Send** once more.
3. **Place order** → receipt: ord_8841, 11:18.
4. **Send this chat to ACKO**, or Next on the corner card. The card stays quiet until **₹1,399** is on screen.
5. Next walks the no, the certificate, the book, and the connection. Skip drops the card and leaves you on the page. Follow-ups if asked: `/claims/new` for the other chats, `/cover` → **What these words mean** for pricing.

## What lives where (files)

- `src/app/page.tsx` — Priya's week. The nine chats, as conversations. Opening one does not file the shop pay.
- `src/engine/decide.ts` — the brain. Pure rules, no database, no model. `src/engine/cases.ts` — the nine transcripts.
- `src/db/store.ts` — the memory. SQLite: the quote and every claim filed.
- `src/app/shop` — Puma Smash 3.0. A real shoe, not makeup. Not affiliated with Puma.
- `src/app/claims/new`, `src/app/claims/[id]` — filing and the evidence sheet (your screen).
- `src/app/cover` — scoring, the certificate, what pays, the fix picture, and the one-incident cap. `src/app/book` — the year's claims across companies. `src/app/connect` — the two live feeds the shop posted.
- The browser never decides. The API calls the engine, the engine returns pay/decline/review with the cited lines.

## Real vs said (if a judge pushes)

Real: decisions, evidence, caps, book, fix notice. Said, not built: signed vendor logs, 7-day notice, 500-chats-one-incident counter, premium rise after a failed fix, Hindi/WhatsApp/voice, IRDAI filing. Answer for all of them: the live version is a filing plus a toggle in the bot tool the brand already uses.

## Milestone ladder

- **M1 — done.** Engine, demo path, repo, handoff doc.
- **M2 — today.** Fresh rehearsal: `npm run reset`, restart, run the opener once. Then record the backup video. Do not wait for Monday.
- **M3 — by Monday 5pm.** Shiva's shop polish and speaker notes merged. Repo invited.
- **M4 — only if M2 and M3 are done early.** Small wow items that break no locks: the live repeat-decline beat (click the same case twice from `/claims/new`), a timeline strip on the evidence sheet (promise 11:14 → order 11:18). Nothing new after Monday 5pm.
