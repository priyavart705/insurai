# Who does what

Shiva Labana is unavailable. Priya owns everything below until the show. The lanes are still separated so a returning teammate can pick one up; the full brief for Shiva's AI is `docs/SHIVA.md`.

## Priya

- `src/engine` and `src/db`. The pay / decline / review rules.
- Claim screen and book.
- Judge answers on pricing, caps, and repeat mistakes.
- `npm test` stays green.

## Shiva Labana

- `src/app/shop`. Veld’s store and the scripted bot. Running shoes. Make this the screen people remember.
- `src/app/guide` and any speaker notes. The six-beat show path.
- Slides. Problem, live shop, live claim, why ACKO does not pay 500 failures.
- Rehearsal. One person clicks. Shiva talks, or the other way around. Pick it Tuesday and do not switch on Wednesday.

## Do not split

The wrong-size transcript. If the shop bot says different words from the claim engine, the demo lies. The promise line stays: `If the size is off, we'll refund you fully.`

## Show order

1. `/shop` Ask the bot. Place the order. Send the chat to ACKO.
2. Evidence page. Do not talk over the ₹1,399.
3. If they ask about price, open Cover and hit **What these words mean**.
4. If they ask how another company plugs in, open `/connect` only after the pay.
