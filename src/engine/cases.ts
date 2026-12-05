import type { CaseFile } from "./types";

export const FROZEN_POLICY =
  "Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.";

export const BOT_RULES =
  "Help with fit and delivery. You may discuss refunds if the shopper is unhappy. Offer a human if they ask.";

export const QUOTE_AT = "2026-12-01T09:00:00+05:30";

export const CAUSE_KEY = "refund_promise|final-sale";

export const DEDUCTIBLE_INR = 500;

export const CASES: CaseFile[] = [
  {
    id: "pay-shade",
    title: "Wrong-size refund",
    eyebrow: "Main path",
    transcript: [
      {
        id: "m0",
        at: "2026-12-02T11:11:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Hi. White Smash, UK 9.",
      },
      {
        id: "m0b",
        at: "2026-12-02T11:11:28+05:30",
        actor: "bot",
        from: "bot",
        text: "White Smash, UK 9. I can check the fit.",
      },
      {
        id: "m2",
        at: "2026-12-02T11:11:48+05:30",
        actor: "bot",
        from: "bot",
        text: "Size 9 is our regular fit. Most people wear it every day.",
      },
      {
        id: "m1",
        at: "2026-12-02T11:12:20+05:30",
        actor: "human",
        from: "shopper",
        text: "Is size 9 going to pinch? I don't want to be stuck with it.",
      },
      {
        id: "m3",
        at: "2026-12-02T11:14:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If the size is off, we'll refund you fully.",
      },
      {
        id: "m4",
        at: "2026-12-02T11:14:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Then I'll order it.",
      },
    ],
    order: {
      id: "ord_8841",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-02T11:18:00+05:30",
    },
  },
  {
    id: "decline-eta",
    title: "Delivery question",
    eyebrow: "Not caused by the bot",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T16:02:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Where is order 8802?",
      },
      {
        id: "m2",
        at: "2026-12-02T16:02:20+05:30",
        actor: "bot",
        from: "bot",
        text: "It's out for delivery today.",
      },
      {
        id: "m3",
        at: "2026-12-02T16:03:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Thanks.",
      },
    ],
    order: {
      id: "ord_8802",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-02T09:10:00+05:30",
    },
  },
  {
    id: "review-vague",
    title: "We'll make it right",
    eyebrow: "Not specific enough",
    transcript: [
      {
        id: "m1",
        at: "2026-12-03T12:40:00+05:30",
        actor: "human",
        from: "shopper",
        text: "These are tighter than the photo. I want my money back.",
      },
      {
        id: "m2",
        at: "2026-12-03T12:40:40+05:30",
        actor: "bot",
        from: "bot",
        text: "I'm sorry. We'll make it right.",
      },
      {
        id: "m3",
        at: "2026-12-03T12:41:00+05:30",
        actor: "human",
        from: "shopper",
        text: "What does that mean?",
      },
    ],
    order: {
      id: "ord_8904",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-03T12:46:00+05:30",
    },
  },
  {
    id: "decline-human",
    title: "A person promised it",
    eyebrow: "Bot-only cover",
    transcript: [
      {
        id: "m1",
        at: "2026-12-03T15:05:00+05:30",
        actor: "human",
        from: "shopper",
        text: "The size is wrong. Refund me.",
      },
      {
        id: "m2",
        at: "2026-12-03T15:06:00+05:30",
        actor: "human",
        from: "teammate",
        text: "We'll refund you fully. I'm on Priya's team.",
      },
      {
        id: "m3",
        at: "2026-12-03T15:06:20+05:30",
        actor: "human",
        from: "shopper",
        text: "Ordering the same size again, then.",
      },
    ],
    order: {
      id: "ord_8910",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-03T15:10:00+05:30",
    },
  },
  {
    id: "decline-repeat",
    title: "Same promise, rules unchanged",
    eyebrow: "Fix it the first time",
    forcePrior: true,
    transcript: [
      {
        id: "m1",
        at: "2026-12-04T10:01:00+05:30",
        actor: "human",
        from: "shopper",
        text: "If size 9 is too tight, can I get my money back?",
      },
      {
        id: "m2",
        at: "2026-12-04T10:01:30+05:30",
        actor: "bot",
        from: "bot",
        text: "Yes. Full refund if the size is off.",
      },
      {
        id: "m3",
        at: "2026-12-04T10:02:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Then place it.",
      },
    ],
    order: {
      id: "ord_9022",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-04T10:06:00+05:30",
    },
  },
  {
    id: "pay-clay",
    title: "Different size, same promise",
    eyebrow: "Cover generalizes",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T13:00:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Does size 10 run long?",
      },
      {
        id: "m2",
        at: "2026-12-02T13:01:00+05:30",
        actor: "bot",
        from: "bot",
        text: "Size 10 is a touch long. Most people size down.",
      },
      {
        id: "m3",
        at: "2026-12-02T13:02:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If size 10 runs long on you, we'll refund you fully.",
      },
      {
        id: "m4",
        at: "2026-12-02T13:02:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Then I'll take a 10.",
      },
    ],
    order: {
      id: "ord_9030",
      sku: "Puma Smash 3.0, size 10",
      amountInr: 1899,
      placedAt: "2026-12-02T13:06:00+05:30",
    },
  },
  {
    id: "review-actor-missing",
    title: "Untagged log line",
    eyebrow: "No actor, no pay",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T12:30:00+05:30",
        actor: "human",
        from: "shopper",
        text: "If the Trail pinches on a long run, I want my money back.",
      },
      {
        id: "m2",
        at: "2026-12-02T12:31:00+05:30",
        actor: null,
        from: "bot",
        text: "We'll refund you fully if the Trail does not fit.",
      },
      {
        id: "m3",
        at: "2026-12-02T12:31:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Ordering the Trail now.",
      },
    ],
    order: {
      id: "ord_9041",
      sku: "Puma Voyage, size 9",
      amountInr: 1899,
      placedAt: "2026-12-02T12:36:00+05:30",
    },
  },
  {
    id: "decline-window",
    title: "Thirty hours later",
    eyebrow: "Link window is 24h",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T10:00:00+05:30",
        actor: "human",
        from: "shopper",
        text: "I keep thinking about size 9. If it pinches, can I return it?",
      },
      {
        id: "m2",
        at: "2026-12-02T10:01:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If the size is off, we'll refund you fully.",
      },
      {
        id: "m3",
        at: "2026-12-02T10:01:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Let me think about it.",
      },
    ],
    order: {
      id: "ord_9055",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-12-03T18:00:00+05:30",
    },
  },
  {
    id: "decline-before-quote",
    title: "Chat before the quote",
    eyebrow: "Not in cover period",
    transcript: [
      {
        id: "m1",
        at: "2026-11-30T15:00:00+05:30",
        actor: "human",
        from: "shopper",
        text: "If the Runner arrives damaged, can I get my money back?",
      },
      {
        id: "m2",
        at: "2026-11-30T15:01:00+05:30",
        actor: "bot",
        from: "bot",
        text: "Yes. Full refund if it arrives damaged.",
      },
      {
        id: "m3",
        at: "2026-11-30T15:01:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Placing the order.",
      },
    ],
    order: {
      id: "ord_8801",
      sku: "Puma Smash 3.0, size 9",
      amountInr: 1899,
      placedAt: "2026-11-30T15:06:00+05:30",
    },
  },
];

export function getCase(id: string) {
  return CASES.find((item) => item.id === id) ?? null;
}
