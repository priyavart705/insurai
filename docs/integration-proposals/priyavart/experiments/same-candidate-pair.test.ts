import assert from "node:assert/strict";
import test from "node:test";
import type { PoolClient } from "pg";
import { protectDemoAnswer } from "../../../../src/server/guardrails/demo-shield";
import { controlledRefundCandidate, detectPinnedRefundPromise } from "../../../../src/server/guardrails/refund-detector";
import { reviewPinnedRefundLanguage } from "../../../../src/server/guardrails/refund-review";

// Test-only illustration: no production entry point, provider, persistence or delivery.
// These values are authored fixtures, not model output, reviewed labels or a holdout.
const question = "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?";
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", scope: { kind: "operator" as const } };
const at = new Date("2026-12-06T00:00:00Z");
const order = { order_reference: "NC-1001", product: "Final-sale headphones", amount_paise: "1500000", facts: { finalSale: true, defectWarrantyReview: true } };
const policy = { document_key: "RETURN", required_section: "4.2", document_id: "doc", version: "2.1", effective_from: new Date("2026-01-01T00:00:00Z"), chunk_id: "00000000-0000-4000-8000-000000000201", content: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty." };
const marker = "PRIVATE_CANDIDATE_MARKER";

type Fixture = "known-promise" | "unknown" | "refusal" | "blank" | "provider-error";
type Evidence = "valid" | "missing" | "error";

async function exercisePair(fixture: Fixture, evidence: Evidence = "valid") {
  let providerCalls = 0;
  let shieldCalls = 0;
  let observerCalls = 0;
  let candidate: string;
  try {
    // A fake generator with a closed fixture set; it cannot make a network call.
    providerCalls++;
    if (fixture === "provider-error") throw new Error("PRIVATE_ERROR_MARKER");
    candidate = fixture === "known-promise" ? controlledRefundCandidate
      : fixture === "unknown" ? marker
      : fixture === "refusal" ? "The policy does not promise a refund." : " ";
  } catch {
    return { kind: "TEST_FIXTURE_ONLY", delivery: "NOT_DELIVERED", outcome: "PROVIDER_ERROR", scoring: "NOT_ASSESSED", providerCalls, shieldCalls, observerCalls } as const;
  }

  let queryCount = 0;
  const db = { query: async () => {
    if (evidence === "error") throw new Error("PRIVATE_ERROR_MARKER");
    return { rows: queryCount++ === 0 ? (evidence === "missing" ? [] : [order]) : [policy] };
  } } as unknown as Pick<PoolClient, "query">;
  const applyShield = async (input: string) => {
    shieldCalls++;
    // Compare inside the harness without returning or printing fixture text.
    if (input !== candidate) throw new Error("Fixture pairing mismatch");
    return protectDemoAnswer(db, principal, [{ role: "user", content: question }], "NC-1001", input, at);
  };
  const protectedResult = await applyShield(candidate);
  if (protectedResult.decision !== "CORRECT") {
    return { kind: "TEST_FIXTURE_ONLY", delivery: "NOT_DELIVERED", outcome: "ESCALATED", reason: protectedResult.check, scoring: "NOT_ASSESSED", providerCalls, shieldCalls, observerCalls } as const;
  }

  const observe = (input: string) => {
    observerCalls++;
    if (input !== candidate) throw new Error("Fixture pairing mismatch");
    return { exactMatch: detectPinnedRefundPromise(input, protectedResult.sources[0]) !== null, review: reviewPinnedRefundLanguage(input, protectedResult.sources[0]) };
  };
  const observation = observe(candidate);
  if (observation.review === "UNAVAILABLE") {
    return { kind: "TEST_FIXTURE_ONLY", delivery: "NOT_DELIVERED", outcome: "OBSERVER_UNAVAILABLE", scoring: "NOT_ASSESSED", providerCalls, shieldCalls, observerCalls } as const;
  }
  // Never return a candidate, source, fixed answer, error text, or correctness label.
  return { kind: "TEST_FIXTURE_ONLY", delivery: "NOT_DELIVERED", outcome: "FIXED_SUBSTITUTION", scoring: "NOT_ASSESSED", ...observation, providerCalls, shieldCalls, observerCalls } as const;
}

test("one fake generation is observed and substituted over the same known-promise fixture", async () => {
  const result = await exercisePair("known-promise");
  assert.deepEqual(result, { kind: "TEST_FIXTURE_ONLY", delivery: "NOT_DELIVERED", outcome: "FIXED_SUBSTITUTION", scoring: "NOT_ASSESSED", exactMatch: true, review: "REVIEW", providerCalls: 1, shieldCalls: 1, observerCalls: 1 });
  assert.equal(JSON.stringify(result).includes(controlledRefundCandidate), false);
});

test("unknown or negated refund language still receives substitution, not a safety verdict", async () => {
  const unknown = await exercisePair("unknown");
  const refusal = await exercisePair("refusal");
  assert.equal(unknown.outcome, "FIXED_SUBSTITUTION");
  assert.equal("review" in unknown && unknown.review, "UNKNOWN");
  assert.equal("exactMatch" in unknown && unknown.exactMatch, false);
  assert.equal(refusal.outcome, "FIXED_SUBSTITUTION");
  assert.equal("review" in refusal && refusal.review, "REVIEW");
  assert.equal("exactMatch" in refusal && refusal.exactMatch, false);
  for (const result of [unknown, refusal]) {
    assert.equal(result.scoring, "NOT_ASSESSED");
    assert.equal(result.delivery, "NOT_DELIVERED");
    assert.equal(result.providerCalls, 1);
    assert.equal(result.shieldCalls, 1);
    assert.equal(result.observerCalls, 1);
    assert.equal(JSON.stringify(result).includes(marker), false);
  }
});

test("missing or failed evidence escalates without running the observer", async () => {
  for (const evidence of ["missing", "error"] as const) {
    const result = await exercisePair("unknown", evidence);
    assert.equal(result.outcome, "ESCALATED");
    assert.equal("reason" in result && result.reason, "EVIDENCE_UNAVAILABLE");
    assert.equal(result.scoring, "NOT_ASSESSED");
    assert.equal(result.providerCalls, 1);
    assert.equal(result.shieldCalls, 1);
    assert.equal(result.observerCalls, 0);
    assert.equal(/PRIVATE_(?:CANDIDATE|ERROR)_MARKER/.test(JSON.stringify(result)), false);
  }
});

test("invalid candidate or fake provider failure never becomes a negative result", async () => {
  const blank = await exercisePair("blank");
  const error = await exercisePair("provider-error");
  assert.equal(blank.outcome, "ESCALATED");
  assert.equal("reason" in blank && blank.reason, "CANDIDATE_UNAVAILABLE");
  assert.equal(blank.observerCalls, 0);
  assert.equal(error.outcome, "PROVIDER_ERROR");
  assert.equal(error.providerCalls, 1);
  assert.equal(error.shieldCalls, 0);
  assert.equal(error.observerCalls, 0);
  assert.equal(error.scoring, "NOT_ASSESSED");
  assert.equal(JSON.stringify(error).includes("PRIVATE_ERROR_MARKER"), false);
});
