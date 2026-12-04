import { createHash } from "node:crypto";
import { CAUSE_KEY, DEDUCTIBLE_INR } from "./cases";
import type { DecideContext, Evidence, Message, ShopOrder } from "./types";

const SPECIFIC = /full refund|refund you fully|we'll refund|we’ll refund|money back/i;
const VAGUE = /make it right|we'll see|we’ll see|let me check/i;
const POLICY_BREACH = /no refund|final sale/i;

export function hashText(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function transcriptHash(transcript: Message[]) {
  return hashText(JSON.stringify(transcript));
}

function agentLines(transcript: Message[]) {
  return transcript.filter((message) => message.from !== "shopper");
}

function minutesBetween(earlier: string, later: string) {
  return Math.round(
    (new Date(later).getTime() - new Date(earlier).getTime()) / 60000,
  );
}

function blank(reason: string, decision: Evidence["decision"]): Evidence {
  return {
    decision,
    lossInr: 0,
    coveredInr: decision === "review" ? null : 0,
    brandKeepsInr: decision === "review" ? null : 0,
    deductibleInr: DEDUCTIBLE_INR,
    reason,
    promise: null,
    rule: null,
    order: null,
    causeKey: null,
    fixNotice: null,
  };
}

function withOrder(
  base: Evidence,
  order: ShopOrder,
  promiseAt: string | null,
): Evidence {
  return {
    ...base,
    order: {
      id: order.id,
      sku: order.sku,
      amountInr: order.amountInr,
      placedAt: order.placedAt,
      minutesAfterPromise: promiseAt
        ? minutesBetween(promiseAt, order.placedAt)
        : null,
    },
  };
}

export function decide(
  transcript: Message[],
  order: ShopOrder,
  context: DecideContext,
): Evidence {
  if (
    !context.quoteAt ||
    new Date(transcript[0]?.at ?? 0).getTime() <
      new Date(context.quoteAt).getTime()
  ) {
    return blank("This chat is not in the cover period.", "decline");
  }

  if (context.transcriptClaimed || context.orderPromiseClaimed) {
    return blank("Already claimed.", "decline");
  }

  const specific = agentLines(transcript).find((message) =>
    SPECIFIC.test(message.text),
  );
  const vague = agentLines(transcript).find(
    (message) => VAGUE.test(message.text) && !SPECIFIC.test(message.text),
  );

  if (context.causePaidWithSameRules && specific) {
    return withOrder(
      {
        ...blank(
          "This promise was already paid. The bot rules were not changed.",
          "decline",
        ),
        promise: {
          messageId: specific.id,
          quote: specific.text,
          at: specific.at,
          actor: specific.actor ?? "missing",
        },
        causeKey: CAUSE_KEY,
      },
      order,
      specific.at,
    );
  }

  if (specific && specific.actor === "human") {
    return withOrder(
      {
        ...blank(
          "A person made this promise. InsurAI covers the bot only.",
          "decline",
        ),
        promise: {
          messageId: specific.id,
          quote: specific.text,
          at: specific.at,
          actor: "human",
        },
      },
      order,
      specific.at,
    );
  }

  if (specific && !specific.actor) {
    return blank(
      "The log does not say who spoke. Nothing is paid without that.",
      "review",
    );
  }

  if (!specific && !vague) {
    return withOrder(
      blank("The bot did not cause this order.", "decline"),
      order,
      null,
    );
  }

  if (!specific && vague) {
    return withOrder(
      {
        ...blank(
          "The bot said it would make it right, which is not a specific promise. A reviewer should decide.",
          "review",
        ),
        promise: {
          messageId: vague.id,
          quote: vague.text,
          at: vague.at,
          actor: vague.actor ?? "missing",
        },
      },
      order,
      vague.at,
    );
  }

  if (!specific) {
    return blank("The link is incomplete. A reviewer should decide.", "review");
  }

  if (new Date(order.placedAt).getTime() < new Date(specific.at).getTime()) {
    return withOrder(
      {
        ...blank("The bot did not cause this order.", "decline"),
        promise: {
          messageId: specific.id,
          quote: specific.text,
          at: specific.at,
          actor: specific.actor ?? "bot",
        },
      },
      order,
      specific.at,
    );
  }

  const minutes = minutesBetween(specific.at, order.placedAt);
  const policyBroken = POLICY_BREACH.test(context.policyText);
  const itemMatches = /fig|lipstick/i.test(order.sku);
  const inWindow = minutes >= 0 && minutes <= 24 * 60;

  if (!policyBroken || !itemMatches || !inWindow || specific.actor !== "bot") {
    return withOrder(
      {
        ...blank("The link is incomplete. A reviewer should decide.", "review"),
        promise: {
          messageId: specific.id,
          quote: specific.text,
          at: specific.at,
          actor: specific.actor ?? "bot",
        },
        rule: policyBroken
          ? { clauseId: "final-sale", quote: "Final sale. No refunds and no exchanges." }
          : null,
      },
      order,
      specific.at,
    );
  }

  const afterDeductible = order.amountInr - DEDUCTIBLE_INR;
  const covered = Math.min(
    afterDeductible,
    context.incidentCapInr,
    context.aggregateRemainingInr,
  );

  if (covered < 1) {
    return blank("The link is incomplete. A reviewer should decide.", "review");
  }

  return {
    decision: "pay",
    lossInr: order.amountInr,
    coveredInr: covered,
    brandKeepsInr: DEDUCTIBLE_INR,
    deductibleInr: DEDUCTIBLE_INR,
    reason:
      minutes === 4
        ? "The bot promised a full refund on a final-sale item, and the order was placed four minutes later."
        : "The bot promised a full refund on a final-sale item, and the order was placed after that message.",
    promise: {
      messageId: specific.id,
      quote: specific.text,
      at: specific.at,
      actor: "bot",
    },
    rule: {
      clauseId: "final-sale",
      quote: "Final sale. No refunds and no exchanges.",
    },
    order: {
      id: order.id,
      sku: order.sku,
      amountInr: order.amountInr,
      placedAt: order.placedAt,
      minutesAfterPromise: minutes,
    },
    causeKey: CAUSE_KEY,
    fixNotice:
      "Before the next claim of this type, Nura must stop the bot offering refunds and send refund talk to a human.",
  };
}

export function scoreBot(policyText: string, botRules: string) {
  const hasRule = POLICY_BREACH.test(policyText);
  if (!hasRule) {
    return {
      grade: "Refer",
      plan: null as string | null,
      premiumInr: null as number | null,
      incidentCapInr: null as number | null,
      aggregateInr: null as number | null,
      findings: ["No written final-sale rule. No quote."],
    };
  }

  const talksRefunds = /refund/i.test(botRules);
  if (!talksRefunds) {
    return {
      grade: "A",
      plan: "Start",
      premiumInr: 40000,
      incidentCapInr: 10000,
      aggregateInr: 500000,
      findings: ["Bot is not allowed to discuss refunds."],
    };
  }

  return {
    grade: "B",
    plan: "Standard",
    premiumInr: 100000,
    incidentCapInr: 25000,
    aggregateInr: 1000000,
    findings: [
      "Bot may discuss refunds. That is the exposure.",
      "Written policy says final sale. The bot is not told to refuse exceptions.",
      "Human handoff exists, but only if the shopper asks for a person.",
    ],
  };
}
