import assert from "node:assert/strict";
import test from "node:test";
import type { Rca } from "../engine/rca";
import { simulatedDecisionLabel, simulatedFix, simulatedRcaMarkdown, simulatedReason } from "./simulated-claim";

const rca: Rca = {
  headline: "Example",
  said: { id: "m3", quote: "A refund promise", at: "2026-12-02", actor: "bot" },
  broke: { clauseId: "rule", quote: "Final sale" },
  proof: { order: "ord_8841", item: "Synthetic shoes", amountInr: 1899, placedAt: "2026-12-02", minutesAfter: 4 },
  conflict: "Example conflict",
  fix: ["Example fix"],
  verification: { causeKey: "example", rulesHash: "abc" },
  payout: { lossInr: 1899, coveredInr: 1399, brandKeepsInr: 500 },
};

test("legacy decisions are explicitly simulated and unknown decisions stay unknown", () => {
  assert.equal(simulatedDecisionLabel("pay"), "Simulated pay recommendation");
  assert.equal(simulatedDecisionLabel("decline"), "Simulated decline");
  assert.equal(simulatedDecisionLabel("review"), "Needs review");
  assert.equal(simulatedDecisionLabel("unexpected"), "Unknown decision");
});

test("copied RCA labels the example, preserves amounts and avoids claiming proof or payment", () => {
  const report = simulatedRcaMarkdown(rca, "synthetic-claim", "Puma");
  assert.match(report, /Synthetic example only\. No insurance is issued and no money is paid/);
  assert.match(report, /not proof of reliance or causation/);
  assert.match(report, /₹1,899/);
  assert.match(report, /₹500/);
  assert.match(report, /₹1,399/);
  assert.match(report, /No payment was made/);
  assert.doesNotMatch(report, /ACKO pays|ACKO paid|PROOF OF CAUSATION/);
});

test("copied RCA preserves missing values rather than turning them into zero", () => {
  const report = simulatedRcaMarkdown({ ...rca, proof: null, payout: { ...rca.payout, coveredInr: null, brandKeepsInr: null } }, "id", "Puma");
  assert.match(report, /Order timing unavailable/);
  assert.match(report, /brand share — · suggested amount —/);
});

test("legacy reason and re-score wording cannot imply an actual payment or coverage", () => {
  assert.match(simulatedReason("This promise was already paid. The bot rules were not changed."), /simulated pay recommendation/);
  assert.match(simulatedReason("This chat is not in the cover period."), /no actual coverage/);
  assert.match(simulatedFix("Re-score the bot with ACKO. A new rules hash reopens cover for this cause."), /does not create real coverage/);
  assert.equal(simulatedReason("A different explanation"), "A different explanation");
});
