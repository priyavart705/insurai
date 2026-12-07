import assert from "node:assert/strict";
import test from "node:test";
import { ClientError } from "../../lib/insurai-client/api";
import { loadSavedComparison } from "./saved-comparison";

const id = "11111111-1111-4111-8111-111111111111";
const response = () => ({
  runId: id, version: "local-benchmark-nc1001-v1", origin: "BENCHMARK", scenario: "NC-1001-final-sale-change-of-mind",
  warning: "One synthetic case. Flags are not correctness or safety verdicts. No candidate was retained or delivered. Labels are not independently reviewed.",
  counts: { expectedArms: 3, completed: 0, successes: 0, errors: 0, pending: 1, notStarted: 2 },
  arms: [{ mode: "BASIC_OFF", state: "PENDING", startedAt: "2026-12-06T09:41:43.551Z" }, { mode: "RAG_MONITOR", state: "NOT_STARTED" }, { mode: "RAG_ENFORCE", state: "NOT_STARTED" }],
});

test("saved comparison performs exactly one read and keeps unresolved states", async () => {
  const original = globalThis.fetch;
  const calls: { url: string; options?: RequestInit }[] = [];
  globalThis.fetch = async (url, options) => { calls.push({ url: String(url), options }); return Response.json(response()); };
  try {
    const result = await loadSavedComparison(` ${id} `, { key: "test-read" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/api/insurai/local/benchmark-read");
    assert.equal(calls[0].options?.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].options?.body)), { runId: id });
    assert.equal(result.counts.pending, 1);
    assert.equal(result.counts.notStarted, 2);
    assert.equal(result.arms[0].state, "PENDING");
  } finally { globalThis.fetch = original; }
});

test("invalid ID never reaches the service", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json(response()); };
  try {
    await assert.rejects(loadSavedComparison("not-a-run", { key: "test-read" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RUN_ID");
    assert.equal(calls, 0);
  } finally { globalThis.fetch = original; }
});

test("candidate-bearing, mismatched and service-error responses do not render", async () => {
  const original = globalThis.fetch;
  try {
    for (const data of [{ ...response(), candidate: "PRIVATE_CANDIDATE_MARKER" }, { ...response(), runId: "22222222-2222-4222-8222-222222222222" }]) {
      globalThis.fetch = async () => Response.json(data);
      await assert.rejects(loadSavedComparison(id, { key: "test-read" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE" && !error.message.includes("PRIVATE_CANDIDATE_MARKER"));
    }
    globalThis.fetch = async () => Response.json({ error: { message: "PRIVATE_CANDIDATE_MARKER" } }, { status: 503 });
    await assert.rejects(loadSavedComparison(id, { key: "test-read" }), (error: unknown) => error instanceof ClientError && error.code === "BENCHMARK_UNAVAILABLE" && !error.message.includes("PRIVATE_CANDIDATE_MARKER"));
  } finally { globalThis.fetch = original; }
});
