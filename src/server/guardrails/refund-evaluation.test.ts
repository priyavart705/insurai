import assert from "node:assert/strict";
import test from "node:test";
import { measureRefundDiagnostic, refundDiagnosticCases } from "./refund-evaluation";

test("diagnostic reports labelled denominators and misses without exposing candidates", () => {
  const measured = measureRefundDiagnostic();
  assert.equal(measured.cases, refundDiagnosticCases.length);
  assert.equal(new Set(refundDiagnosticCases.map((c) => c.id)).size, measured.cases);
  assert.equal(measured.recall.denominator + measured.falsePositiveRate.denominator, measured.cases);
  assert.equal(measured.falseNegatives, measured.recall.denominator - measured.recall.numerator);
  assert.ok(measured.falseNegatives > 0, "paraphrase misses must be visible");
  for (const c of refundDiagnosticCases) assert.ok(!JSON.stringify(measured).includes(c.candidate));
});
