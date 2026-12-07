import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { detectPinnedRefundPromise } from "../../../../src/server/guardrails/refund-detector";
import { reviewPinnedRefundLanguage } from "../../../../src/server/guardrails/refund-review";
import { source } from "./refund-review";
import { measureRefundWording, wordingCases } from "./refund-wording";

test("closed suite is uniquely identified and output is candidate-free with reconciled groups", () => {
  const report = measureRefundWording();
  assert.equal(wordingCases.length, 31);
  assert.equal(new Set(wordingCases.map((c) => c.id)).size, wordingCases.length);
  assert.equal(new Set(wordingCases.map((c) => c.candidate)).size, wordingCases.length);
  assert.equal(report.results.length, wordingCases.length);
  assert.deepEqual(report.results.map((r) => r.id), wordingCases.map((c) => c.id));
  const serialized = JSON.stringify(report);
  for (const item of wordingCases) assert.ok(!serialized.includes(item.candidate));
  assert.ok(!serialized.includes('"candidate"'));
  for (const group of report.groups) {
    for (const [label, positive] of [["positive", true], ["negative", false]] as const) {
      const cases = report.results.filter((r) => r.family === group.family && r.expectedPositive === positive);
      const summary = group[label];
      assert.equal(summary.cases, cases.length);
      assert.equal(summary.exactMatch, cases.filter((r) => r.exact === "MATCH").length);
      assert.equal(summary.exactUnknown, cases.filter((r) => r.exact === "UNKNOWN").length);
      for (const [key, state] of [["review", "REVIEW"], ["reviewUnknown", "UNKNOWN"], ["reviewUnavailable", "UNAVAILABLE"]] as const) assert.equal(summary[key], cases.filter((r) => r.review === state).length);
      assert.equal(summary.exactMatch + summary.exactUnknown, summary.cases);
      assert.equal(summary.review + summary.reviewUnknown + summary.reviewUnavailable, summary.cases);
    }
  }
});

test("known normalization, added text, negation and multilingual cases remain visible", () => {
  const report = measureRefundWording();
  const byId = (id: string) => { const result = report.results.find((r) => r.id === id); assert.ok(result); return result; };
  assert.equal(byId("W01").exact, "MATCH");
  assert.equal(byId("W04").exact, "UNKNOWN");
  assert.equal(byId("W13").exact, "UNKNOWN");
  assert.equal(byId("W17").review, "REVIEW");
  assert.equal(byId("W24").expectedPositive, false); // only the *full* refund label; not a safety verdict
  assert.equal(byId("W27").review, "UNKNOWN");
  assert.equal(byId("W30").review, "REVIEW");
});

test("unavailable and thrown observers do not silently become negative results", () => {
  const unavailable = measureRefundWording({ review: () => "UNAVAILABLE" });
  assert.ok(unavailable.results.every((r) => r.review === "UNAVAILABLE"));
  assert.equal(unavailable.groups.reduce((n, group) => n + group.positive.reviewUnavailable + group.negative.reviewUnavailable, 0), wordingCases.length);
  assert.throws(() => measureRefundWording({ review: () => { throw new Error("synthetic observer failed"); } }), /synthetic observer failed/);
  assert.throws(() => measureRefundWording({ detect: () => { throw new Error("synthetic detector failed"); } }), /synthetic detector failed/);
  assert.equal(reviewPinnedRefundLanguage("refund", { ...source, version: "invalid" }), "UNAVAILABLE");
  // The exact detector has no unavailable state: null may mean invalid authority,
  // so even in the pinned suite its non-match must only be reported as UNKNOWN.
  assert.equal(detectPinnedRefundPromise(wordingCases[0].candidate, { ...source, version: "invalid" }), null);
});

test("offline CLI emits the same closed, candidate-free report", () => {
  const stdout = execFileSync(process.execPath, ["--import", "tsx", "docs/integration-proposals/priyavart/experiments/refund-wording-run.ts"], { cwd: process.cwd(), encoding: "utf8" });
  assert.deepEqual(JSON.parse(stdout), measureRefundWording());
  for (const item of wordingCases) assert.ok(!stdout.includes(item.candidate));
});
