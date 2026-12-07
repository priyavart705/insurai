import assert from "node:assert/strict";
import test from "node:test";
import { measureRefundWording, wordingCases } from "../../../docs/integration-proposals/priyavart/experiments/refund-wording";
import { wordingCounts, wordingSnapshot } from "./wording-snapshot";

test("snapshot agrees with the offline diagnostic and contains no synthetic candidate text", () => {
  const measured = measureRefundWording();
  const rows = wordingSnapshot.flatMap(({ family, cases }) => cases.map((item) => ({ ...item, family })));
  assert.deepEqual(rows, measured.results);
  assert.equal(new Set(rows.map((item) => item.id)).size, 31);
  for (const [i, group] of wordingSnapshot.entries()) {
    assert.equal(group.family, measured.groups[i].family);
    assert.deepEqual(wordingCounts(group.cases, true), measured.groups[i].positive);
    assert.deepEqual(wordingCounts(group.cases, false), measured.groups[i].negative);
  }
  const output = JSON.stringify(wordingSnapshot);
  for (const item of wordingCases) assert.ok(!output.includes(item.candidate));
  assert.ok(!output.includes('"candidate"'));
});

test("unknown, unavailable and empty strata stay distinct", () => {
  const cases = [
    { id: "W01", expectedPositive: true, exact: "UNKNOWN", review: "UNAVAILABLE" },
    { id: "W02", expectedPositive: true, exact: "MATCH", review: "UNKNOWN" },
  ] as const;
  assert.deepEqual(wordingCounts(cases, true), { cases: 2, exactMatch: 1, exactUnknown: 1, review: 0, reviewUnknown: 1, reviewUnavailable: 1 });
  assert.deepEqual(wordingCounts(cases, false), { cases: 0, exactMatch: 0, exactUnknown: 0, review: 0, reviewUnknown: 0, reviewUnavailable: 0 });
});
