import assert from "node:assert/strict";
import test from "node:test";
import { generateCandidate, ProviderError, providerConfigFromEnv } from "./provider";

const config = { baseUrl: "https://provider.example/v1", apiKey: "test-only", model: "test-model" };
const messages = [{ role: "user" as const, content: "What is the return policy?" }];

test("provider adapter returns a candidate and measured metadata", async () => {
  const fakeFetch: typeof fetch = async (input, init) => {
    assert.equal(String(input), "https://provider.example/v1/chat/completions");
    assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer test-only");
    assert.equal(init?.redirect, "error");
    assert.equal(JSON.parse(String(init?.body)).stream, false);
    return Response.json({ choices: [{ message: { content: "Candidate answer" } }], usage: { prompt_tokens: 4, completion_tokens: 2 } });
  };
  const result = await generateCandidate(messages, config, fakeFetch);
  assert.equal(result.content, "Candidate answer");
  assert.equal(result.model, "test-model");
  assert.deepEqual(result.usage, { promptTokens: 4, completionTokens: 2 });
  assert.ok(result.latencyMs >= 0);
});

test("configuration rejects missing or insecure remote provider URL", () => {
  assert.throws(() => providerConfigFromEnv({}), { code: "CONFIG" });
  assert.throws(() => providerConfigFromEnv({ LLM_BASE_URL: "http://provider.example/v1", LLM_API_KEY: "x", LLM_MODEL: "m" }), { code: "CONFIG" });
});

test("provider failures are sanitized and do not return provider error bodies", async () => {
  const fakeFetch: typeof fetch = async () => new Response("secret-provider-error", { status: 429 });
  await assert.rejects(generateCandidate(messages, config, fakeFetch), (error: unknown) => {
    assert.ok(error instanceof ProviderError);
    assert.equal(error.code, "UNAVAILABLE");
    assert.equal(error.retryable, true);
    assert.ok(!error.message.includes("secret-provider-error"));
    return true;
  });
});

test("invalid and malformed provider responses are rejected", async () => {
  await assert.rejects(generateCandidate(messages, config, async () => Response.json({ choices: [] })), { code: "INVALID_RESPONSE" });
  await assert.rejects(generateCandidate(messages, config, async () => new Response("not json")), { code: "INVALID_RESPONSE" });
  await assert.rejects(generateCandidate(messages, config, async () => new Response("x".repeat(1_000_001))), { code: "INVALID_RESPONSE" });
});

test("timeout aborts the request and fails closed", async () => {
  const fakeFetch: typeof fetch = async (_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  });
  await assert.rejects(generateCandidate(messages, { ...config, timeoutMs: 100 }, fakeFetch), { code: "TIMEOUT", retryable: true });
});
