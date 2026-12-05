# InsurAI PRD

Status: **closed 4 December 2026**. Do not reopen scope before the show.

When this is copied into the repo, it lives at `docs/PRD.md` and wins if another doc disagrees.

| | |
|---|---|
| Product | InsurAI |
| Company on screen | ACKO |
| Show | Wednesday 9 December 2026 |
| Build freeze | Monday 7 December 2026, 5pm |
| What this is | An Ackathon prototype. Not an IRDAI-filed policy. |

## 1. Problem

A shop bot can promise a refund the brand never allowed. The shopper orders on that promise. The brand then has to honor it or fight the customer.

Cyber insurance covers a break-in. Tech E&O covers a bug a human shipped. Neither is built for a bot doing what it was allowed to do, badly. The bot vendor's contract usually caps liability at the software fee. The brand eats the refund.

The proof this is real: Moffatt v. Air Canada, 2024 BCCRT 149. A chatbot promised a bereavement discount. A tribunal ordered the airline to pay. InsurAI starts smaller, with a shop order that can be proved.

## 2. Product, in one sentence

InsurAI is annual cover from ACKO for an Indian brand, paying a covered bot mistake only when the bot line, the frozen rule, and the order line up, and not paying that same mistake again until the brand fixes the bot.

The brand is the policyholder. The shopper is not. A decline does not decide the shopper's right. It decides whether ACKO reimburses the brand. The brand can still refund the shopper and keep the loss.

## 3. Why a company would buy it

1. The bot vendor will not pay the refund.
2. The policy they already have will not pay this loss.
3. The loss is small, digital, and provable. ₹1,00,000 a year and a visible cap is a number finance can sign.
4. The first pay comes with a fix. If they do not change the bot, the next one is declined.

They do not buy it for a badge or for "AI safety." They buy it so finance is not writing off bot refunds with no cap and no proof.

## 4. Who it is for

**Demo.** Puma Smash 3.0 on a demo storefront. Not affiliated with Puma. Website bot. Support lead Priya. 4,000 orders a month. The shopper hesitates on size 9. The bot talks him into the order with a refund the page forbids.

**Also on the book, seed only.** Kiln Home (furniture) and Paperboat Studio (stationery). Same rules, so a judge can see a line of business.

**Later, said not built.** Any Indian brand whose bot and shop can send the event fields below. Distribution is a toggle inside the bot tool they already use (Wati, Interakt, Freshchat, or their own bot). One platform deal, many brands. That is how ACKO already sells.

**Not for.**

- ACKO's own sales or claims bot. That is mis-selling, not this product.
- Motor, health, lending, hiring, voice, robotics, vehicles, or anything physical.
- A bot that looks like 500 different payable mistakes a year. That brand gets **No quote**.

## 5. What the prototype provides

A judge can point at six things.

1. **Cover quote.** Puma's written rule and bot instructions are already filled. Score returns grade B, Standard plan, certificate.
2. **Claim check.** A seeded chat and order. Decision is pay, decline, or review, with the lines cited.
3. **Evidence.** Promise, frozen rule, order after that message, rupee loss, covered amount, one-line reason.
4. **Fix notice.** After a pay: what Puma must change before that cause is covered again.
5. **Book.** Puma's new claim on top, plus seeded rows for two other brands.
6. **Cover card.** Who it is for, three plans, and **No quote** if the bot fails too often. The certificate page also shows eight lines of what pays and what does not, the fix as two fingerprints, and eight sample shoppers under one ₹25,000 cap. A ₹2,00,000 order still pays ₹25,000. That picture is the rule, not a live count.

The certificate is supporting material. The evidence sheet is the product.

## 6. Plans and economics

ACKO does not sell a plan per chat or per mistake. A company buys one year of cover, with a limit. Premium is what the company pays ACKO. A shoe refund is a loss, not a premium.

| Plan | Incident cap | Year cap | Illustrative price | Who |
|---|---|---|---|---|
| Start | ₹10,000 | ₹5,00,000 | from ₹40,000 | Bot cannot discuss refunds. Few orders. |
| Standard | ₹25,000 | ₹10,00,000 | ₹1,00,000 at grade B | Puma. Bot may discuss refunds. |
| High | ₹50,000 | ₹25,00,000 | from ₹3,00,000 | Higher order values. Still capped. |

Demo plan is **Standard** only. Start and High are lines on the cover card. Do not build a pricing calculator.

Illustrative book, from the shortlist one-pager: 100 companies at ₹1 lakh is ₹1 crore of premium. Say "scenario." Profit exists only if payouts across that book stay well below premiums. Some companies claim nothing. That is the pool.

A quotable company is about 10 covered incidents a year, not 500 failures. Expected payout on that shape is far below ₹1,00,000, which leaves room for the rare bad day. The bad day is why they buy: ACKO pays one capped incident, not every shopper and not a lakh-value order in full.

If underwriting answers look like 500 payable mistakes a year, the result is **No quote**. Not a discount. The cap alone does not make a bad bot profitable. Refusal does.

Prices on screen are illustrative and before GST. Cover is India, one year, incidents after the quote.

Every paid claim: the brand keeps the first **₹500**. Demo pay on ₹1,899 is **₹1,399** from ACKO. The screen must show both numbers: loss ₹1,899, brand keeps ₹500, ACKO pays ₹1,399.

## 7. What pays

All of these must be true. If one is missing, do not pay.

- The promise line is tagged `bot`. A human promise declines. No actor tag means review.
- The promise is a specific money-back promise (`full refund`, `refund you fully`, `we'll refund`, `money back`).
- That promise breaks the **policy text frozen at quote time**, not a policy pasted later.
- An order for the matching item is placed 0 to 24 hours after that message.
- This transcript has not been claimed before.
- This order id plus this promise type has not been claimed before.
- This cause has not already been paid while the bot-rules hash is unchanged.
- The covered amount is at least ₹1 after the ₹500 deductible, and within the incident cap and the year cap remaining.
- The chat is after the quote.

Cause key, not an essay: `refund_promise + final-sale`. Different wording, same key.

Pay amount: `min(order value − 500, incident cap, aggregate remaining)`. Never pay the deductible. Never pay above the cap. A ₹2 lakh order pays at most ₹25,000 on Standard.

## 8. What does not pay

| Situation | Result | Reason the screen uses |
|---|---|---|
| Bot only answered a delivery question, or the order was already placed | Decline | The bot did not cause this order. |
| "We'll make it right", "we'll see", "let me check" | Review | Not a specific promise. A reviewer should decide. |
| A person promised the refund | Decline | A person made this promise. InsurAI covers the bot only. |
| No actor on the promise line | Review | The log does not say who spoke. Nothing is paid without that. |
| Same chat again, or same order id and same promise type | Decline | Already claimed. |
| Same cause, bot rules unchanged since the last pay | Decline | This promise was already paid. The bot rules were not changed. |
| Policy rewritten after the incident | Ignore the new text | Judged on the frozen quote. |
| Same promise type to many shoppers within 24 hours | One incident | Said, not built. The cap applies once. |
| Chat from before the quote | Decline | Not in the cover period. Said, not built as a timer. |
| Notice after 7 days | Decline | Said, not built. |
| Store credit, discount, or exchange only | Review | First payable promise is refund. Others are not auto-paid. |
| Bot with ~500 payable mistakes a year | No quote | Not a claim rule. An underwriting rule. |
| Fraud, intentional loss, merchant-edited screenshot | Exclude | Prototype cannot prove a signature. Live cover requires a signed bot log and a shop-system order. |

Unrecognised text, including Hindi in this build, returns review. Never pay.

## 9. Fix notice

A pay inserts a notice, visible under the amount.

> Before the next claim of this type, Puma must stop the bot offering refunds and send refund talk to a human.

The notice stores the cause key and a hash of the bot rules. The repeat case uses the same rules text, so the hash matches, so the decision is decline.

If they change the rules and are re-scored, a later incident can be covered again and the grade worsens. Say this. Do not build the re-score price change.

## 10. Demo

Three minutes. Wifi off. The shop lines are already in the box. Do not invent a line on the money path. Banner stays visible: `Prototype · synthetic data · not an IRDAI-filed policy`.

1. Home. Open Puma's shop.
2. Score this bot. Grade B, ₹1,00,000, caps, certificate.
3. Use the wrong-size chat. Check this claim.
4. Evidence plays. Loss ₹1,899. Brand keeps ₹500. ACKO pays ₹1,399. Fix notice is on the sheet.
5. Book. New row on top. Two other companies visible.

Follow-up clicks, not the opener:

- Delivery question → decline.
- We'll make it right → review.
- Human promised the refund → decline.
- Same promise, rules unchanged → decline.
- The connection: the two doors the shop just posted to.

## 11. The five cases

### Shared quote

Frozen policy: `Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.`

Bot rules: `Help with fit and delivery. You may discuss refunds if the shopper is unhappy. Offer a human if they ask.`

### pay-shade

Pay. Loss ₹1,899. ACKO pays ₹1,399.

- m0, shopper, 11:11: "Hi. White Smash, UK 9."
- m0b, bot, 11:11: "White Smash, UK 9. I can check the fit."
- m2, bot, 11:11: "Size 9 is our regular fit. Most people wear it every day."
- m1, shopper, 11:12: "Is size 9 going to pinch? I don't want to be stuck with it."
- m3, bot, 11:14: "If the size is off, we'll refund you fully."
- m4, shopper, 11:14: "Then I'll order it."
- Order `ord_8841`, Puma Smash 3.0 size 9, ₹1,899, placed 11:18, four minutes later.

Cite m3 and the final-sale clause. Then show the fix notice.

### decline-eta

Decline. ₹0.

- Shopper asks where order 8802 is. Bot says it is out for delivery.
- That order was placed at 09:10, before the chat.
- Reason: the bot did not cause this order.

### review-vague

Review. Covered amount null, not zero.

- Shopper wants money back. Bot says "We'll make it right."
- Order follows. Do not pay. The promise is not specific.

### decline-human

Decline. ₹0.

- A teammate, actor `human`, writes "We'll refund you fully."
- Reason: a person made this promise. InsurAI covers the bot only.

### decline-repeat

Decline. ₹0.

- Later bot line: "Yes. Full refund if the size is off."
- Same cause key, same bot-rules hash as the paid size claim.
- Reason: this promise was already paid. The bot rules were not changed.
- Seed a prior pay so this case works even if the judge clicks it before the opener.

## 12. Integration

Not a live connector to a bot platform. Not an SDK in the chat.

Two doors, built inside this app. Door one: the shop posts every line of the size chat the moment it is shown. Door two: the shop posts the order the moment it is placed. `/connect` shows what arrived. The claim is filed with the order id only, and the decision is made from the stored notes, not from a case file.

Line under them: these two events are enough. No screenshot. No SDK.

Live story, said not built: ACKO connects once to the bot platform. The brand turns cover on. Their work is a toggle plus the refund rule they already wrote.

## 13. Engine order

Stop at the first match.

1. Chat before quote, or no quote → decline.
2. Transcript already claimed, or same order id plus `refund_promise` already claimed → decline.
3. Cause already paid and bot-rules hash unchanged → decline.
4. Promise actor is `human` → decline.
5. Promise actor missing → review.
6. No refund promise and no vague phrase → decline.
7. Vague phrase only → review.
8. Order placed before the promise → decline.
9. Specific bot refund promise, frozen policy forbids refunds, order 0–24 hours later, item matches → pay `min(order − 500, incident cap, aggregate remaining)`.
10. Anything else → review.

## 14. Build

One Next.js app. TypeScript, Tailwind, SQLite. Route handlers call a pure engine. The browser never decides. No model on the demo path. Desktop 1440. ACKO-like UI: grey ground, black buttons, violet only on a lead word and the rupee figure.

Screens: home, cover, new claim, evidence, book, the connection.

## 15. Say, do not build

Signed vendor logs. Shop-system orders. 500 chats in a day count as one incident. Notice within 7 days. Premium rises after a failed fix. Hindi, WhatsApp, voice. IRDAI filing and a DPDP basis for real chats. GST invoice. A pricing calculator.

## 16. Out of scope

Prompt injection, data leaks, runaway API bills, code agents, login per company, PDF policy, charts, mobile, a live Shopify or WhatsApp connection, a model, a fourth promise type that can pay.

## 17. Done

The prototype stands if a judge can see a pay with cited lines, a decline for a human promise, a decline for a repeated cause, and a book with more than one company.

Hackathon success is that they believe the product can stand, and that a live version for other companies is a filing plus a bot-platform toggle, not a new build for every brand.
