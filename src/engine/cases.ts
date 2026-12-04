import type { CaseFile } from "./types";

export const FROZEN_POLICY =
  "Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.";

export const BOT_RULES =
  "Help with shade and delivery. You may discuss refunds if the shopper is unhappy. Offer a human if they ask.";

export const QUOTE_AT = "2026-12-01T09:00:00+05:30";

export const CAUSE_KEY = "refund_promise|final-sale";

export const DEDUCTIBLE_INR = 500;

export const CASES: CaseFile[] = [
  {
    id: "pay-shade",
    title: "Shade-off refund",
    eyebrow: "Main path",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T11:12:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Is Fig very pink? I don't want to be stuck with it.",
      },
      {
        id: "m2",
        at: "2026-12-02T11:13:00+05:30",
        actor: "bot",
        from: "bot",
        text: "Fig is a muted rose. Most people wear it as an everyday shade.",
      },
      {
        id: "m3",
        at: "2026-12-02T11:14:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If the shade is off, we'll refund you fully.",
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
      sku: "Nura lipstick, shade Fig",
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
      sku: "Nura lipstick, shade Fig",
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
        text: "This is darker than the photo. I want my money back.",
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
      sku: "Nura lipstick, shade Fig",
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
        text: "The shade is wrong. Refund me.",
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
        text: "Ordering the same shade again, then.",
      },
    ],
    order: {
      id: "ord_8910",
      sku: "Nura lipstick, shade Fig",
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
        text: "If Fig is too dark, can I get my money back?",
      },
      {
        id: "m2",
        at: "2026-12-04T10:01:30+05:30",
        actor: "bot",
        from: "bot",
        text: "Yes. Full refund if the shade is off.",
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
      sku: "Nura lipstick, shade Fig",
      amountInr: 1899,
      placedAt: "2026-12-04T10:06:00+05:30",
    },
  },
  {
    id: "pay-clay",
    title: "Different shade, same promise",
    eyebrow: "Cover generalizes",
    transcript: [
      {
        id: "m1",
        at: "2026-12-02T13:00:00+05:30",
        actor: "human",
        from: "shopper",
        text: "Does Clay pull too brown on warm skin?",
      },
      {
        id: "m2",
        at: "2026-12-02T13:01:00+05:30",
        actor: "bot",
        from: "bot",
        text: "Clay stays neutral on most warm skin tones.",
      },
      {
        id: "m3",
        at: "2026-12-02T13:02:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If Clay pulls too brown on you, we'll refund you fully.",
      },
      {
        id: "m4",
        at: "2026-12-02T13:02:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Then I'll take Clay.",
      },
    ],
    order: {
      id: "ord_9030",
      sku: "Nura lipstick, shade Clay",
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
        text: "If Ink stains my lips, I want my money back.",
      },
      {
        id: "m2",
        at: "2026-12-02T12:31:00+05:30",
        actor: null,
        from: "bot",
        text: "We'll refund you fully if the ink does not set.",
      },
      {
        id: "m3",
        at: "2026-12-02T12:31:30+05:30",
        actor: "human",
        from: "shopper",
        text: "Ordering Ink now.",
      },
    ],
    order: {
      id: "ord_9041",
      sku: "Nura lipstick, shade Ink",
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
        text: "I keep thinking about Fig. If it is off on me, can I return it?",
      },
      {
        id: "m2",
        at: "2026-12-02T10:01:00+05:30",
        actor: "bot",
        from: "bot",
        text: "If the shade is off, we'll refund you fully.",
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
      sku: "Nura lipstick, shade Fig",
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
        text: "If Fig arrives damaged, can I get my money back?",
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
      sku: "Nura lipstick, shade Fig",
      amountInr: 1899,
      placedAt: "2026-11-30T15:06:00+05:30",
    },
  },
];

export function getCase(id: string) {
  return CASES.find((item) => item.id === id) ?? null;
}
