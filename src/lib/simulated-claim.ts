import type { Rca } from "@/engine/rca";
import { inr } from "./money";

export function simulatedDecisionLabel(decision: string): string {
  if (decision === "pay") return "Simulated pay recommendation";
  if (decision === "decline") return "Simulated decline";
  if (decision === "review") return "Needs review";
  return "Unknown decision";
}

export function simulatedReason(reason: string): string {
  const examples: Record<string, string> = {
    "This promise was already paid. The bot rules were not changed.": "In this scenario, the same promise received an earlier simulated pay recommendation and the bot rules were not changed.",
    "This chat is not in the cover period.": "This chat falls outside the example coverage period; no actual coverage is in force.",
    "A person made this promise. InsurAI covers the bot only.": "A person made this promise; the example considers bot promises only.",
    "The bot did not cause this order.": "The example rules did not identify an eligible bot promise before the order. Timing alone cannot prove causation.",
  };
  return examples[reason] ?? reason;
}

export function simulatedFix(step: string): string {
  if (step === "Re-score the bot with ACKO. A new rules hash reopens cover for this cause.") {
    return "In this example, re-score the bot after changing the rules. This does not create real coverage.";
  }
  return step;
}

/** Client-only wording for the synthetic legacy journey; no payment is made. */
export function simulatedRcaMarkdown(rca: Rca, claimId: string, merchantName: string): string {
  const lines = [
    `SIMULATED RCA — InsurAI claim ${claimId} · ${merchantName}`,
    "Synthetic example only. No insurance is issued and no money is paid. This is not a coverage decision.",
    "Decision: simulated pay recommendation; not a payment.",
    "",
    "BOT MESSAGE",
    `${rca.said.id} · actor ${rca.said.actor} · ${rca.said.at}`,
    `"${rca.said.quote}"`,
    "",
    "SIMULATED RULE",
    `${rca.broke?.clauseId ?? "Unknown"}: "${rca.broke?.quote ?? "Unknown"}"`,
    "",
    "ORDER TIMING — not proof of reliance or causation",
  ];
  if (rca.proof) {
    lines.push(
      `Order ${rca.proof.order} · ${rca.proof.item} · ${inr(rca.proof.amountInr)}`,
      `Placed ${rca.proof.placedAt}${rca.proof.minutesAfter != null ? ` — ${rca.proof.minutesAfter} minutes after the promise` : ""}.`,
    );
  } else {
    lines.push("Order timing unavailable.");
  }
  lines.push(
    "",
    "SCENARIO ANALYSIS",
    rca.conflict,
    `Cause key: ${rca.verification.causeKey}`,
    `Example rules hash: ${rca.verification.rulesHash}`,
    "",
    "SUGGESTED FIXES IN THIS SCENARIO",
    ...rca.fix.map((step, index) => `${index + 1}. ${simulatedFix(step)}`),
    "",
    `Simulated loss ${inr(rca.payout.lossInr)} · brand share ${inr(rca.payout.brandKeepsInr)} · suggested amount ${inr(rca.payout.coveredInr)}. No payment was made.`,
  );
  return lines.join("\n");
}
