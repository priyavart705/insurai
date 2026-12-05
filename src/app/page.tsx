import { Shell } from "@/components/Shell";
import { Desk, type DeskChat } from "@/components/Desk";
import { CASES, FROZEN_POLICY, QUOTE_AT } from "@/engine/cases";
import { decide } from "@/engine/decide";

const blurbs: Record<string, string> = {
  "pay-shade": "Bot promised a full refund. He ordered.",
  "pay-clay": "Cover is not stuck to one SKU.",
  "decline-eta": "Delivery. The bot did not cause a loss.",
  "decline-human": "A person promised. Cover is the bot only.",
  "review-vague": "Too vague to pay.",
  "review-actor-missing": "Cannot tell who spoke.",
  "decline-repeat": "You did not fix the bot.",
  "decline-window": "The link is 24 hours.",
  "decline-before-quote": "Not in the cover period.",
};

const order = [
  "pay-shade",
  "pay-clay",
  "decline-eta",
  "decline-human",
  "review-vague",
  "review-actor-missing",
  "decline-repeat",
  "decline-window",
  "decline-before-quote",
];

function week(): DeskChat[] {
  return order.flatMap((id) => {
    const file = CASES.find((item) => item.id === id);
    if (!file) return [];
    const evidence = decide(file.transcript, file.order, {
      policyText: FROZEN_POLICY,
      quoteAt: QUOTE_AT,
      incidentCapInr: 25000,
      aggregateRemainingInr: 1000000,
      transcriptClaimed: false,
      orderPromiseClaimed: false,
      causePaidWithSameRules: Boolean(file.forcePrior),
    });
    return [
      {
        id: file.id,
        title: file.title,
        eyebrow: file.eyebrow,
        blurb: blurbs[file.id] ?? file.eyebrow,
        decision: evidence.decision,
        coveredInr: evidence.coveredInr,
        reason: evidence.reason,
        transcript: file.transcript,
        sku: file.order.sku,
        orderId: file.order.id,
        amountInr: file.order.amountInr,
      },
    ];
  });
}

export default function Home() {
  return (
    <Shell>
      <Desk chats={week()} />
    </Shell>
  );
}
