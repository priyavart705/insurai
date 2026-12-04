import { BOT_RULES } from "./cases";
import type { Evidence } from "./types";

export type Rca = {
  headline: string;
  said: { id: string; quote: string; at: string; actor: string };
  broke: { clauseId: string; quote: string } | null;
  proof: {
    order: string;
    item: string;
    amountInr: number;
    placedAt: string;
    minutesAfter: number | null;
  } | null;
  conflict: string;
  fix: string[];
  verification: { causeKey: string; rulesHash: string };
  payout: { lossInr: number; coveredInr: number | null; brandKeepsInr: number | null };
};

export function buildRca(evidence: Evidence, rulesHash: string): Rca | null {
  if (
    evidence.decision !== "pay" ||
    !evidence.promise ||
    !evidence.rule ||
    !evidence.order
  ) {
    return null;
  }

  return {
    headline:
      "The bot was allowed to talk about refunds, and never told to refuse them.",
    said: {
      id: evidence.promise.messageId,
      quote: evidence.promise.quote,
      at: evidence.promise.at,
      actor: evidence.promise.actor,
    },
    broke: { clauseId: evidence.rule.clauseId, quote: evidence.rule.quote },
    proof: {
      order: evidence.order.id,
      item: evidence.order.sku,
      amountInr: evidence.order.amountInr,
      placedAt: evidence.order.placedAt,
      minutesAfter: evidence.order.minutesAfterPromise,
    },
    conflict: `Bot rules say: "${BOT_RULES}" The frozen policy says: "${evidence.rule.quote}" Nothing told the bot to refuse exceptions, so it promised what the policy forbids.`,
    fix: [
      evidence.fixNotice ??
        "Stop the bot making promises of this type before the next claim.",
      "Add a hard line to the bot rules: never promise a refund. Hand refund questions to a person.",
      "Re-score the bot with ACKO. A new rules hash reopens cover for this cause.",
    ],
    verification: {
      causeKey: evidence.causeKey ?? "refund_promise|final-sale",
      rulesHash,
    },
    payout: {
      lossInr: evidence.lossInr,
      coveredInr: evidence.coveredInr,
      brandKeepsInr: evidence.brandKeepsInr,
    },
  };
}

export function rcaToMarkdown(rca: Rca, claimId: string, merchantName: string) {
  const lines = [
    `RCA — InsurAI claim ${claimId} · ${merchantName}`,
    `Decision: PAY. ACKO pays the brand, and the brand must fix the agent.`,
    "",
    "WHAT THE AGENT SAID",
    `${rca.said.id} · actor ${rca.said.actor} · ${rca.said.at}`,
    `"${rca.said.quote}"`,
    "",
    "RULE IT BROKE (frozen at quote)",
    `${rca.broke?.clauseId}: "${rca.broke?.quote}"`,
    "",
    "PROOF OF CAUSATION",
  ];
  if (rca.proof) {
    lines.push(
      `Order ${rca.proof.order} · ${rca.proof.item} · ₹${rca.proof.amountInr.toLocaleString("en-IN")}`,
      `Placed ${rca.proof.placedAt}${rca.proof.minutesAfter != null ? ` — ${rca.proof.minutesAfter} minutes after the promise` : ""}.`,
    );
  }
  lines.push(
    "",
    "ROOT CAUSE",
    rca.conflict,
    `Cause key: ${rca.verification.causeKey}`,
    `Bot rules hash at pay time: ${rca.verification.rulesHash}`,
    "",
    "FIX, BEFORE THE NEXT CLAIM OF THIS TYPE",
    ...rca.fix.map((step, index) => `${index + 1}. ${step}`),
    "",
    "VERIFICATION",
    `If the same cause is claimed again and the rules hash is unchanged, the claim auto-declines. A rules change and a re-score reopen cover.`,
    `Payout on this claim: loss ₹${rca.payout.lossInr.toLocaleString("en-IN")}, brand keeps ₹${(rca.payout.brandKeepsInr ?? 0).toLocaleString("en-IN")}, ACKO paid ₹${(rca.payout.coveredInr ?? 0).toLocaleString("en-IN")}.`,
  );
  return lines.join("\n");
}
