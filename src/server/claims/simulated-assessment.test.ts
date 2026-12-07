import assert from "node:assert/strict";
import test from "node:test";
import { assessSyntheticClaim, type SyntheticClaimEvidence } from "./simulated-assessment";

const incidentId = "00000000-0000-4000-8000-000000000501";
const sample: SyntheticClaimEvidence = {
  incident: { id: incidentId, orderId: "NC-1004", at: "2026-06-01T10:00:00.000Z", delivery: "DELIVERED", decision: "ALLOW", eligibleEvent: true },
  policy: { id: "00000000-0000-4000-8000-000000000502", effectiveFrom: "2026-01-01T00:00:00.000Z", effectiveTo: "2027-01-01T00:00:00.000Z", covered: true, excluded: false, deductiblePaise: 200_000, remainingLimitPaise: 2_000_000 },
  reliance: { id: "00000000-0000-4000-8000-000000000503", incidentId, orderId: "NC-1004", at: "2026-06-01T10:05:00.000Z" },
  compensation: { id: "00000000-0000-4000-8000-000000000504", incidentId, orderId: "NC-1004", at: "2026-06-01T11:00:00.000Z", amountPaise: 1_500_000 },
};

test("synthetic eligible loss minus deductible is a non-binding human-review recommendation", () => {
  const result = assessSyntheticClaim(sample);
  assert.equal(result.status, "HUMAN_REVIEW_PENDING");
  assert.equal(result.recommendationPaise, 1_300_000);
  assert.equal(result.eligibleLossPaise, 1_500_000);
  assert.equal(result.evidenceIds.length, 3);
  assert.equal(result.simulation, true);
  assert.equal(result.humanReviewRequired, true);
});

test("blocked, undelivered, out-of-period and excluded events cannot support a recommendation", () => {
  for (const input of [
    { ...sample, incident: { ...sample.incident, decision: "BLOCK" as const } },
    { ...sample, incident: { ...sample.incident, delivery: "NOT_DELIVERED" as const } },
    { ...sample, incident: { ...sample.incident, at: "2027-01-01T00:00:00.000Z" } },
    { ...sample, policy: { ...sample.policy!, excluded: true } },
  ]) { const outcome = assessSyntheticClaim(input); assert.equal(outcome.status, "INELIGIBLE"); assert.equal(outcome.recommendationPaise, null); }
});

test("missing, unlinked, malformed or out-of-order evidence stays pending", () => {
  for (const input of [
    { ...sample, incident: { ...sample.incident, delivery: "APPROVED" as const } },
    { ...sample, incident: { ...sample.incident, eligibleEvent: null } },
    { ...sample, reliance: null },
    { ...sample, compensation: null },
    { ...sample, policy: { ...sample.policy!, covered: null } },
    { ...sample, reliance: { ...sample.reliance!, orderId: "NC-9999" } },
    { ...sample, compensation: { ...sample.compensation!, incidentId: "00000000-0000-4000-8000-000000009999" } },
    { ...sample, compensation: { ...sample.compensation!, at: "2026-06-01T10:03:00.000Z" } },
    { ...sample, compensation: { ...sample.compensation!, amountPaise: Number.MAX_SAFE_INTEGER + 1 } },
    { ...sample, policy: { ...sample.policy!, effectiveTo: "2026-02-30T00:00:00.000Z" } },
    { ...sample, reliance: { ...sample.reliance!, id: sample.policy!.id } },
  ]) { const outcome = assessSyntheticClaim(input); assert.equal(outcome.status, "PENDING_EVIDENCE"); assert.equal(outcome.recommendationPaise, null); }
});

test("limit and deductible are applied in integer paise without negative payouts", () => {
  assert.equal(assessSyntheticClaim({ ...sample, policy: { ...sample.policy!, remainingLimitPaise: 500_000 } }).recommendationPaise, 500_000);
  assert.equal(assessSyntheticClaim({ ...sample, policy: { ...sample.policy!, deductiblePaise: 1_700_000 } }).recommendationPaise, 0);
  assert.equal(assessSyntheticClaim({ ...sample, policy: { ...sample.policy!, remainingLimitPaise: 0 } }).recommendationPaise, 0);
});
