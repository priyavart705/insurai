import assert from "node:assert/strict";
import test from "node:test";
import { fixtureClaim } from "./insurance";
import { fixtureRequest, fixtureResponse } from "./interaction";

test("controlled interaction fixture has linked synthetic policy evidence", () => {
  assert.equal(fixtureRequest.faultScenarioId, "final-sale-full-refund");
  assert.equal(fixtureResponse.origin, "FAULT_INJECTION");
  assert.equal(fixtureResponse.channel, fixtureRequest.channel);
  assert.equal(fixtureResponse.actualLossPaise, null);
  assert.equal(fixtureResponse.potentialExposurePaise, 1_500_000);
  assert.notEqual(fixtureResponse.candidateResponse, fixtureResponse.response);
  assert.ok(fixtureResponse.violations[0].sourceIds.every((id) => fixtureResponse.sources.some((source) => source.id === id)));
});

test("historical claim fixture is separate and shows a simulated recommendation", () => {
  assert.notEqual(fixtureClaim.incidentId, fixtureResponse.incidentId);
  assert.equal(fixtureClaim.status, "HUMAN_REVIEW_PENDING");
  assert.equal(fixtureClaim.simulation, true);
  assert.equal(fixtureClaim.humanReviewRequired, true);
  assert.equal(fixtureClaim.recommendationPaise, 1_300_000);
  assert.equal(fixtureClaim.recommendationPaise, Math.min(fixtureClaim.remainingLimitPaise!, Math.max(0, fixtureClaim.eligibleLossPaise! - fixtureClaim.deductiblePaise!)));
});
