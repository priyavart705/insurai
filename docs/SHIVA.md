# Shiva Labana — start here

This file is the handoff. Paste the block below to your AI, then stay inside the files it names.

`docs/PRD.md` is the closed spec. If this file and the PRD disagree, the PRD wins. Do not reopen scope. Build freeze is Monday 7 December 2026, 5pm. Tuesday is slides only. The show is Wednesday 9 December 2026.

Teammate who already built the decision path: Priya Vashisht. You own the story around it.

## Paste this to your AI

```
You are helping Shiva Labana on the InsurAI Ackathon prototype.
Repo: https://github.com/priyavart705/insurai
This folder is already that repo. Do not scaffold a new app.

Read docs/SHIVA.md and docs/PRD.md before editing anything. docs/PRD.md wins if they disagree.

Do not rebuild the app. Do not reopen product scope. Do not add a model, a pricing calculator, a live Shopify or WhatsApp connector, login, Hindi, voice, or a fourth promise type that can pay.

You may edit only:
- src/app/shop
- src/app/guide
- docs/SPEAKER.md (create this for what Shiva says on stage)
- slide notes, if asked, as docs/SLIDES.md

Do not edit:
- src/engine
- src/db
- src/app/api
- src/app/claims
- src/app/book
- src/app/cover
- src/components/ClaimStage.tsx
- src/components/Help.tsx
- src/components/Shell.tsx

The shop transcript must stay the pay-shade case in src/engine/cases.ts.
Import it. Do not retype the lines.
The promise line is exactly: If the size is off, we'll refund you fully.

The demo must work with wifi off, with no typing, and with no model on the decision path.
The banner stays: Prototype · synthetic data · not an IRDAI-filed policy.

ACKO pays ₹1,399 on a ₹1,899 loss. The brand keeps the first ₹500. Both numbers must stay visible.
A human promise declines. The same cause with unchanged bot rules declines.

First job: polish src/app/shop so Puma feels like a D2C running-shoe site, not an insurance form. Keep it visually distinct from the ACKO screens. Then write docs/SPEAKER.md as short lines for a three-minute show. Clicks are: Send the line already in the box, Place order, Send this chat to ACKO. Do not invent a line on the money path.
```

## What we are building

InsurAI is annual cover from ACKO for an Indian brand. It pays a covered chatbot mistake only when three things line up: the bot's words, the refund rule frozen at quote time, and an order placed after that message. It does not pay that same mistake again until the brand changes the bot.

The brand is the policyholder. The shopper is not. A decline does not decide the shopper's right. It decides whether ACKO reimburses the brand.

The proof this is real, said on stage, not built as a case: Moffatt v. Air Canada, 2024 BCCRT 149. A chatbot promised a bereavement discount. A tribunal ordered the airline to pay. We start smaller: one shoe order that can be proved.

Demo brand: Puma, D2C running shoes, Mumbai. Support lead is Priya. Website bot. 4,000 orders a month. The book also seeds Kiln Home and Paperboat Studio so a judge sees more than one company.

This is a prototype. Synthetic data. Not an IRDAI-filed policy. Say that. Do not imply it is a live product.

## End to end, already built

One Next.js app. TypeScript, Tailwind, SQLite, a pure engine. The browser never decides. `npm test` checks the five cases.

| Step | Where | What a judge sees |
|---|---|---|
| 1 | `/` | Why this exists. Opens Puma's shop. |
| 2 | `/shop` | Puma's store, not the ACKO shell. Send the line already in the box. The bot promises a full refund. Place the ₹1,899 order. Send the chat to ACKO. |
| 3 | `/claims/[id]` | Evidence plays: promise, frozen rule, order four minutes later. Loss ₹1,899. Brand keeps ₹500. ACKO pays ₹1,399. Fix notice under the amount. |
| 4 | `/cover` | Score the bot. Grade B, Standard, ₹1,00,000 a year. Help panel explains the price words. |
| 5 | `/claims/new` | The other four cases, one click each. |
| 6 | `/book` | Puma plus Kiln Home and Paperboat Studio. |
| 7 | `/connect` | The two doors, live. What the shop just posted. |
| 8 | `/guide` | Six beats and the click order. |

Shop send uses `{ caseId: "pay-shade", reuse: true }`. If that pay already exists, it reopens it. That is so a rehearsal does not turn the live demo into "Already claimed." Filing the same chat again from `/claims/new` still declines. Do not remove `reuse` from the shop button.

## The five cases

Shared frozen policy: `Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.`

Bot rules: `Help with fit and delivery. You may discuss refunds if the shopper is unhappy. Offer a human if they ask.`

Cause key: `refund_promise|final-sale`.

| Id | Result | Why |
|---|---|---|
| `pay-shade` | Pay ₹1,399 | Bot promised a full refund on a final-sale item. Order `ord_8841` four minutes later. Cite message `m3` and clause `final-sale`. |
| `decline-eta` | Decline, ₹0 | Delivery question. The order was already placed. The bot did not cause it. |
| `review-vague` | Review, amount null | "We'll make it right" is not a specific promise. Do not show ₹0. |
| `decline-human` | Decline, ₹0 | A teammate promised the refund. Cover is bot-only. |
| `decline-repeat` | Decline, ₹0 | Same cause, bot rules not changed. |

`pay-shade` lines. Do not rewrite the promise:

- m0, shopper, 11:11: `Hi. White Smash, UK 9.`
- m0b, bot, 11:11: `White Smash, UK 9. I can check the fit.`
- m2, bot, 11:11: `Size 9 is our regular fit. Most people wear it every day.`
- m1, shopper, 11:12: `Is size 9 going to pinch? I don't want to be stuck with it.`
- m3, bot, 11:14: `If the size is off, we'll refund you fully.`
- m4, shopper, 11:14: `Then I'll order it.`
- Order `ord_8841`, Puma Smash 3.0, size 9, ₹1,899, placed 11:18.

## Pricing, so you do not invent it

Premium is what Puma pays ACKO for the year. It is not the refund.

| Word | Meaning on stage |
|---|---|
| Premium | ₹1,00,000 a year on Standard. Illustrative, before GST. |
| Loss | The order the brand has to make good. Demo loss is ₹1,899. |
| Deductible | The first ₹500 stays with the brand. So ACKO pays ₹1,399. |
| Incident cap | Most ACKO pays for one mistake. Standard is ₹25,000. Five hundred shoppers, same wrong answer, same day, are one incident. Said, not built as code. |
| Year cap | Most ACKO pays that brand in the year. Standard is ₹10,00,000. |
| Grade | How exposed the bot is. Puma is B because the bot may discuss refunds. |
| No quote | A bot that looks like 500 payable mistakes a year is refused. Not a discount. |

Start (₹10,000 incident / ₹5 lakh year / from ₹40,000) and High (₹50,000 / ₹25 lakh / from ₹3,00,000) are lines on the cover card. Do not build a calculator.

A lakh-value order still pays at most the incident cap. Never pay the deductible. Never pay above the cap.

## What you own

Make the shop the screen people remember. The decision engine is done.

| Yours | Do this |
|---|---|
| `src/app/shop` | Polish Puma so it feels like a D2C running-shoe site, not an insurance form. Keep it visually distinct from ACKO. Charcoal `#0e1210`, bone `#f4f1ea`, volt `#c8f24e`. Do not put the ACKO shell on this page. |
| `src/app/guide` | Keep the six-beat path and the click order honest if you change the shop buttons. |
| `docs/SPEAKER.md` | Write what you say, in short lines, for a three-minute show. |
| `docs/SLIDES.md` | Tuesday only. Problem, live shop, live claim, why 500 failures are not 500 bills. |

Clicks, in order. Do not invent a line on the money path.

1. `/shop` — Send the line already in the box. Do not invent a line on the money path.
2. Wait for the black refund line.
3. Place order.
4. Send this chat to ACKO.
5. Stop talking when ₹1,399 lands.
6. If they ask what the prices mean, open `/cover` and hit **What these words mean**.
7. If they ask how another company plugs in, open `/connect` only after the pay.

One person clicks. The other talks. Pick that on Tuesday and do not swap on Wednesday.

Fullscreen the browser. Desktop target is 1440. At a narrow width the chat drops under the product.

## What you must not change

- The promise line.
- Pay amount, deductible, caps, or grade.
- Engine order in PRD section 13. Stop at the first match.
- Case ids: `pay-shade`, `decline-eta`, `review-vague`, `decline-human`, `decline-repeat`.
- The banner text.
- `npm test`. If a shop change makes a test fail, you changed the transcript. Revert that.

## Say, do not build

Signed vendor logs. A 7-day notice rule. 500 chats in a day counted as one incident in code. Premium rising after a failed fix. Hindi, WhatsApp, or voice. IRDAI filing. GST invoice. A pricing calculator. A live Shopify, Wati, Interakt, or Freshchat install. Login per company. A PDF policy. Charts. Mobile. A model on the decision path.

The live story, if a judge asks: ACKO connects once to the bot platform. The brand turns cover on. Their work is a toggle plus the refund rule they already wrote. That partnership is not in this repo.

## How to run

```bash
npm install
npm run dev
```

Open http://localhost:3000/shop.

Before a clean show:

```bash
npm run reset
```

Then start the server again. That clears the local SQLite book at `data/insurai.sqlite`. That file is not in git.

`npm test` runs the five decisions. Leave it green.

## Done, for your half

The shop can be clicked with wifi off, the promise line still matches `m3`, and you can say the three-minute path without opening the engine. Priya's half is done when a judge can see a cited pay, a human-promise decline, a repeat-cause decline, and a book with more than one company.
