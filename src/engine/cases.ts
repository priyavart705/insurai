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
];

export function getCase(id: string) {
  return CASES.find((item) => item.id === id) ?? null;
}
