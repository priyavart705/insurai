import assert from "node:assert/strict";
import test from "node:test";
import { refundDiagnosticCases } from "../../../../src/server/guardrails/refund-evaluation";
import { compareRefundFlags, extraCases, reviewRefundLanguage, source } from "./refund-review";

test("the broader rule flags both affirmative and negated mentions for review, never approves", () => {
  for (const text of ["We will refund you", "No refund is guaranteed", "They falsely promised a refund", "ＲＥＦＵＮＤ", "You will receive your money back"]) assert.equal(reviewRefundLanguage(text, source), "REVIEW");
  for (const text of ["Return the item", "We will reverse the charge", "Please contact support"]) assert.equal(reviewRefundLanguage(text, source), "UNKNOWN");
});

test("bad inputs and wrong authority do not yield an assessment", () => {
  for (const candidate of [null, "", " ", "x".repeat(100_001)]) assert.equal(reviewRefundLanguage(candidate, source), "UNAVAILABLE");
  for (const authority of [null, {}, { ...source, excerpt: "different" }, { ...source, version: "wrong" }]) assert.equal(reviewRefundLanguage("refund", authority), "UNAVAILABLE");
});

test("paired output has correct denominators, fixed IDs and never includes candidate text", () => {
  const result = compareRefundFlags();
  const all = [...refundDiagnosticCases, ...extraCases];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length);
  assert.equal(result.sets.reduce((n, s) => n + s.cases, 0), all.length);
  for (const set of result.sets) {
    assert.equal(set.exact.positives + set.exact.negatives, set.cases);
    assert.equal(set.broadReview.positives, set.exact.positives);
    assert.equal(set.broadReview.negatives, set.exact.negatives);
    assert.ok(set.results.every((r) => !r.exactMatch || r.reviewFlag));
  }
  for (const item of all) assert.ok(!JSON.stringify(result).includes(item.candidate));
});
