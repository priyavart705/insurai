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
    const body = JSON.parse(String(init?.body));
    assert.equal(body.stream, false);
    assert.equal(body.chat_template_kwargs, undefined);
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

test("NVIDIA thinking disable is explicit, host-restricted and included in requests", async () => {
  const env = { LLM_BASE_URL: "https://integrate.api.nvidia.com/v1", LLM_API_KEY: "test-only", LLM_MODEL: "test-model", LLM_NVIDIA_DISABLE_THINKING: "1" };
  const configured = providerConfigFromEnv(env);
  assert.equal(configured.nvidiaDisableThinking, true);
  await generateCandidate(messages, { ...configured, maxOutputTokens: 400 }, async (_input, init) => {
    const body = JSON.parse(String(init?.body));
    assert.deepEqual(body.chat_template_kwargs, { enable_thinking: false });
    assert.equal(body.max_tokens, 400);
    return Response.json({ choices: [{ message: { content: "Candidate answer" } }] });
  });
  assert.throws(() => providerConfigFromEnv({ ...env, LLM_BASE_URL: "https://provider.example/v1" }), { code: "CONFIG" });
  assert.throws(() => providerConfigFromEnv({ ...env, LLM_NVIDIA_DISABLE_THINKING: "yes" }), { code: "CONFIG" });
  await assert.rejects(generateCandidate(messages, { ...config, nvidiaDisableThinking: true }, async () => { throw new Error("must not call"); }), { code: "CONFIG" });
  assert.equal(providerConfigFromEnv({ ...env, LLM_NVIDIA_DISABLE_THINKING: "0" }).nvidiaDisableThinking, undefined);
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
  await assert.rejects(generateCandidate(messages, config, async () => Response.json({ choices: [{ message: { content: null, reasoning_content: "untrusted internal reasoning" }, finish_reason: "length" }] })), { code: "INVALID_RESPONSE" });
});

test("timeout aborts the request and fails closed", async () => {
  const fakeFetch: typeof fetch = async (_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  });
  await assert.rejects(generateCandidate(messages, { ...config, timeoutMs: 100 }, fakeFetch), { code: "TIMEOUT", retryable: true });
});
