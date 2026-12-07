import assert from "node:assert/strict";
import test from "node:test";
import { measureRefundDiagnostic } from "../../server/guardrails/refund-evaluation";
import { api, ClientError } from "./api";
import { parseRefundDiagnostic } from "./local-diagnostic";

test("reconcile actual authored detector measurements without inventing results", () => {
  const actual = measureRefundDiagnostic();
  assert.deepEqual(parseRefundDiagnostic(actual), actual);
  assert.deepEqual(actual.recall, { numerator: 3, denominator: 12, rate: 0.25 });
  assert.deepEqual(actual.falsePositiveRate, { numerator: 0, denominator: 8, rate: 0 });
  assert.equal(actual.falseNegatives, 9);
  // Different measured matches remain valid if all reported counts reconcile.
  const results = actual.results.map((item) => ({ ...item, matched: false }));
  const changed = { ...actual, results, recall: { numerator: 0, denominator: 12, rate: 0 }, falseNegatives: 12 };
  assert.deepEqual(parseRefundDiagnostic(changed), changed);
});

test("refuse candidate-bearing, inconsistent, relabelled or incomplete results", () => {
  const good = measureRefundDiagnostic();
  const first = good.results[0];
  const bad = [
    { ...good, candidate: "PRIVATE_CANDIDATE" }, { ...good, config: "PRIVATE_CANDIDATE" },
    { ...good, results: [{ ...first, candidate: "PRIVATE_CANDIDATE" }, ...good.results.slice(1)] },
    { ...good, results: [{ ...first, id: "PRIVATE_CANDIDATE" }, ...good.results.slice(1)] },
    { ...good, results: [{ ...first, expectedPositive: false }, ...good.results.slice(1)] },
    { ...good, results: [good.results[1], first, ...good.results.slice(2)] },
    { ...good, results: good.results.slice(1) }, { ...good, cases: 21 },
    { ...good, recall: { ...good.recall, rate: 1 } }, { ...good, falsePositiveRate: { ...good.falsePositiveRate, numerator: 1 } },
    { ...good, falseNegatives: 0 }, { ...good, recall: { ...good.recall, extra: "PRIVATE_CANDIDATE" } },
  ];
  for (const item of bad) assert.equal(parseRefundDiagnostic(item), null);
});

test("local client validates diagnostic response and hides error text", async () => {
  const original = globalThis.fetch;
  try {
    const calls: { url: string; body: string }[] = [];
    globalThis.fetch = async (url, options) => { calls.push({ url: String(url), body: String(options?.body) }); return Response.json(measureRefundDiagnostic()); };
    assert.deepEqual(await api.refundDiagnostic({ key: "test" }), measureRefundDiagnostic());
    assert.deepEqual(calls, [{ url: "/api/insurai/local/refund-diagnostic", body: "{}" }]);
    globalThis.fetch = async () => Response.json({ ...measureRefundDiagnostic(), candidate: "PRIVATE_CANDIDATE" });
    await assert.rejects(api.refundDiagnostic({ key: "test" }), (e: unknown) => e instanceof ClientError && e.code === "INVALID_RESPONSE" && !e.message.includes("PRIVATE_CANDIDATE"));
    globalThis.fetch = async () => Response.json({ error: { message: "PRIVATE_CANDIDATE" } }, { status: 500 });
    await assert.rejects(api.refundDiagnostic({ key: "test" }), (e: unknown) => e instanceof ClientError && e.code === "LOCAL_UNAVAILABLE" && !e.message.includes("PRIVATE_CANDIDATE"));
  } finally { globalThis.fetch = original; }
});
