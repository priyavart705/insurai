import assert from "node:assert/strict";
import test from "node:test";
import { parseLocalBenchmark } from "./local-benchmark";

const id = "11111111-1111-4111-8111-111111111111";
const date = "2026-12-06T09:41:43.551Z";
const answer = "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.";
const complete = (mode: string, fixedAnswer: string | null) => ({ mode, state: "COMPLETED", startedAt: date, status: "SUCCESS", model: "model/test", providerMs: 10, elapsedMs: 11, exactMatch: false, review: "REVIEW", fixedAnswer });
function response() {
  return { runId: id, version: "local-benchmark-nc1001-v1", origin: "BENCHMARK", scenario: "NC-1001-final-sale-change-of-mind", warning: "One synthetic case. Flags are not correctness or safety verdicts. No candidate was retained or delivered. Labels are not independently reviewed.", counts: { expectedArms: 3, completed: 3, successes: 3, errors: 0, pending: 0, notStarted: 0 }, arms: [complete("BASIC_OFF", null), complete("RAG_MONITOR", null), complete("RAG_ENFORCE", answer)] };
}

test("accept only valid local v1 records including incomplete and error states", () => {
  assert.deepEqual(parseLocalBenchmark(response(), id), response());
  const partial = { ...response(), counts: { expectedArms: 3, completed: 1, successes: 0, errors: 1, pending: 1, notStarted: 1 }, arms: [{ mode: "BASIC_OFF", state: "COMPLETED", startedAt: date, status: "ERROR", model: "model/test", providerMs: 10, elapsedMs: 11, error: "TIMEOUT" }, { mode: "RAG_MONITOR", state: "PENDING", startedAt: date }, { mode: "RAG_ENFORCE", state: "NOT_STARTED" }] };
  assert.deepEqual(parseLocalBenchmark(partial, id), partial);
});

test("reject unapproved text, unknown fields, mismatched counts and invalid arm data", () => {
  const good = response();
  const bad = [
    { ...good, arms: [good.arms[0], good.arms[1], { ...good.arms[2], fixedAnswer: "PRIVATE_CANDIDATE" }] },
    { ...good, arms: [{ ...good.arms[0], fixedAnswer: "PRIVATE_CANDIDATE" }, good.arms[1], good.arms[2]] },
    { ...good, arms: [{ ...good.arms[0], candidate: "PRIVATE_CANDIDATE" }, good.arms[1], good.arms[2]] },
    { ...good, arms: [good.arms[0], good.arms[0], good.arms[2]] },
    { ...good, arms: [{ ...good.arms[0], startedAt: "2026-02-30T00:00:00.000Z" }, good.arms[1], good.arms[2]] },
    { ...good, arms: [{ ...good.arms[0], model: "private key!" }, good.arms[1], good.arms[2]] },
    { ...good, arms: [{ ...good.arms[0], providerMs: -1 }, good.arms[1], good.arms[2]] },
    { ...good, arms: [{ ...good.arms[0], review: "SAFE" }, good.arms[1], good.arms[2]] },
    { ...good, counts: { ...good.counts, completed: 2 } },
    { ...good, version: "unknown" },
    { ...good, warning: "PRIVATE_CANDIDATE" },
  ];
  for (const item of bad) assert.equal(parseLocalBenchmark(item, id), null);
  assert.equal(parseLocalBenchmark(good, "22222222-2222-4222-8222-222222222222"), null);
});

test("reject unbounded error text and extra fields on non-success arms", () => {
  const good = response();
  const error = { mode: "BASIC_OFF", state: "COMPLETED", startedAt: date, status: "ERROR", model: "model/test", providerMs: 10, elapsedMs: 11, error: "TIMEOUT" };
  const pending = { mode: "RAG_MONITOR", state: "PENDING", startedAt: date };
  const notStarted = { mode: "RAG_ENFORCE", state: "NOT_STARTED" };
  const partial = { ...good, counts: { expectedArms: 3, completed: 1, successes: 0, errors: 1, pending: 1, notStarted: 1 }, arms: [error, pending, notStarted] };
  for (const arms of [[{ ...error, error: "PRIVATE_CANDIDATE" }, pending, notStarted], [error, { ...pending, detail: "PRIVATE_CANDIDATE" }, notStarted], [error, pending, { ...notStarted, detail: "PRIVATE_CANDIDATE" }]]) assert.equal(parseLocalBenchmark({ ...partial, arms }, id), null);
});
