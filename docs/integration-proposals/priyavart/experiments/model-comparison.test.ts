import assert from "node:assert/strict";
import test from "node:test";
import { ProviderError, type ProviderMessage } from "../../../../src/server/llm/provider";
import { compareSyntheticModel } from "./model-comparison";

const config = { baseUrl: "https://provider.example/v1", apiKey: "PRIVATE_KEY_MARKER", model: "model-test" };
const result = (content: string) => ({ content, model: config.model, latencyMs: 1, usage: { promptTokens: null, completionTokens: null } });

test("same synthetic question and configured model, distinct static context, candidate-free summaries", async () => {
  const seen: ProviderMessage[][] = [];
  const data = await compareSyntheticModel(config, async (messages, actualConfig) => {
    assert.equal(actualConfig, config);
    seen.push(messages);
    return result("PRIVATE_CANDIDATE_MARKER: refund in full");
  });
  assert.equal(seen.length, 2);
  assert.equal(seen[0][0].content, seen[1][0].content);
  assert.equal(JSON.parse(seen[1][1].content).question, seen[0][1].content);
  assert.match(seen[1][1].content, /Final-sale items are not eligible/);
  assert.ok(data.runs.every((run) => run.status === "SUCCESS" && run.review === "REVIEW" && run.durationMs >= 0));
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE_CANDIDATE_MARKER|PRIVATE_KEY_MARKER|provider\.example/);
});

test("errors and invalid outputs are measured without leaking details or retrying", async () => {
  let calls = 0;
  const data = await compareSyntheticModel(config, async () => {
    calls++;
    if (calls === 1) throw new ProviderError("TIMEOUT", true);
    return { ...result("PRIVATE_MARKER"), model: "unexpected" };
  });
  assert.equal(calls, 2);
  assert.deepEqual(data.runs.map((r) => r.status === "ERROR" ? r.error : "SUCCESS"), ["TIMEOUT", "INVALID_RESPONSE"]);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE_MARKER|PRIVATE_KEY_MARKER/);
});

test("unknown errors and invalid model labels are not echoed", async () => {
  const data = await compareSyntheticModel(config, async () => { throw new Error("PRIVATE_ERROR_MARKER"); });
  assert.deepEqual(data.runs.map((r) => r.status === "ERROR" ? r.error : "SUCCESS"), ["UNAVAILABLE", "UNAVAILABLE"]);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE_ERROR_MARKER/);
  await assert.rejects(compareSyntheticModel({ ...config, model: "secret spaces" }), /Invalid configured model identifier/);
});
