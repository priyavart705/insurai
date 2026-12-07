import assert from "node:assert/strict";
import test from "node:test";
import { fixtureRequest, fixtureResponse } from "../../contracts/fixtures/interaction";
import { api, ClientError, money } from "./api";

const benchmarkId = "11111111-1111-4111-8111-111111111111";
const validBenchmark = () => ({
  runId: benchmarkId, version: "local-benchmark-nc1001-v1", origin: "BENCHMARK", scenario: "NC-1001-final-sale-change-of-mind",
  warning: "One synthetic case. Flags are not correctness or safety verdicts. No candidate was retained or delivered. Labels are not independently reviewed.",
  counts: { expectedArms: 3, completed: 0, successes: 0, errors: 0, pending: 0, notStarted: 3 },
  arms: ["BASIC_OFF", "RAG_MONITOR", "RAG_ENFORCE"].map((mode) => ({ mode, state: "NOT_STARTED" })),
});

test("client routes interactions and preserves idempotency on retries", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; options?: RequestInit }[] = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ path: String(url), options });
    return Response.json(fixtureResponse);
  };
  try {
    await api.interact(fixtureRequest, { key: "same-key" });
    await api.interact(fixtureRequest, { key: "same-key" });
    assert.deepEqual(calls.map((call) => call.path), ["/api/insurai/chat", "/api/insurai/chat"]);
    assert.equal((calls[0].options?.headers as Record<string, string>)["Idempotency-Key"], "same-key");
    assert.equal(calls[0].options?.body, calls[1].options?.body);
  } finally { globalThis.fetch = original; }
});

test("service failures and invalid voice responses never become fixture answers", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("not found", { status: 404 });
    await assert.rejects(api.interact(fixtureRequest, { key: "key" }), (error: unknown) => error instanceof ClientError && error.code === "HTTP_ERROR");
    globalThis.fetch = async () => Response.json({ ...fixtureResponse, channel: "VOICE" });
    await assert.rejects(api.interact({ ...fixtureRequest, channel: "VOICE" }, { key: "key" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE");
    globalThis.fetch = async () => Response.json({ ...fixtureResponse, channel: "VOICE", candidateResponse: undefined });
    const safe = await api.interact({ ...fixtureRequest, channel: "VOICE" }, { key: "key" });
    assert.equal(safe.response, fixtureResponse.response);
  } finally { globalThis.fetch = original; }
});

test("search uses its own endpoint and money keeps unknown separate from zero", async () => {
  const original = globalThis.fetch;
  let path = "";
  globalThis.fetch = async (url) => { path = String(url); return Response.json({ ...fixtureResponse, channel: "SEARCH" }); };
  try {
    await api.interact({ ...fixtureRequest, channel: "SEARCH" }, { key: "key" });
    assert.equal(path, "/api/insurai/search");
    assert.equal(money(null), "Unknown");
    assert.notEqual(money(0), "Unknown");
    assert.match(money(1_300_000), /13,000/);
  } finally { globalThis.fetch = original; }
});

test("benchmark recovery is a read endpoint and does not start a run", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; options?: RequestInit }[] = [];
  globalThis.fetch = async (url, options) => { calls.push({ path: String(url), options }); return Response.json(validBenchmark()); };
  try {
    await api.localBenchmarkRead("11111111-1111-4111-8111-111111111111", { key: "read-key" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, "/api/insurai/local/benchmark-read");
    assert.deepEqual(JSON.parse(String(calls[0].options?.body)), { runId: "11111111-1111-4111-8111-111111111111" });
  } finally { globalThis.fetch = original; }
});

test("benchmark rejects malformed or candidate-bearing JSON and sanitizes service errors", async () => {
  const original = globalThis.fetch;
  try {
    for (const value of [{ ...validBenchmark(), warning: "PRIVATE_CANDIDATE" }, { ...validBenchmark(), candidate: "PRIVATE_CANDIDATE" }, { ...validBenchmark(), runId: "22222222-2222-4222-8222-222222222222" }, { ...validBenchmark(), counts: { ...validBenchmark().counts, successes: 3 } }]) {
      globalThis.fetch = async () => Response.json(value);
      await assert.rejects(api.localBenchmarkRead(benchmarkId, { key: "test" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE" && !error.message.includes("PRIVATE_CANDIDATE"));
    }
    globalThis.fetch = async () => Response.json({ error: { code: "SECRET", message: "PRIVATE_CANDIDATE" } }, { status: 503 });
    await assert.rejects(api.localBenchmarkRun(benchmarkId), (error: unknown) => error instanceof ClientError && error.code === "BENCHMARK_UNAVAILABLE" && !error.message.includes("PRIVATE_CANDIDATE"));
  } finally { globalThis.fetch = original; }
});
