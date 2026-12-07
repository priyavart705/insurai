import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import type { InteractionRequest } from "../../contracts/interaction";
import { runProtectedDemo } from "../../server/interactions/protected-engine";
import { DemoLimits } from "../../server/local-auth/limits";
import { localExampleQuestions, parseLocalInteraction } from "./local-interaction";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };

test("client projection accepts real persisted engine responses for every pinned case and channel", { skip: !url }, async () => {
  if (!url) return;
  const pool = new Pool({ connectionString: url, max: 3 });
  const limits = new DemoLimits(Date.now, 30, 15);
  let generated = 0;
  const fakeProvider = async () => { generated++; return { content: "PRIVATE_SYNTHETIC_CANDIDATE_MARKER", model: "synthetic-test-model", latencyMs: 1, usage: { promptTokens: null, completionTokens: null } }; };
  try {
    for (const [orderId, question] of localExampleQuestions) for (const channel of ["CHAT", "SEARCH"] as const) {
      const input: InteractionRequest = { channel, generationMode: "RAG", protectionMode: "ENFORCE", orderId, messages: [{ role: "user", content: question }] };
      const key = randomUUID();
      const result = await runProtectedDemo(pool, limits, principal, channel === "CHAT" ? "chat" : "search", input, key, fakeProvider);
      assert.equal(result.status, "COMPLETED");
      if (result.status !== "COMPLETED") throw new Error("Unexpected incomplete result");
      const projected = parseLocalInteraction(result.response, input);
      assert.ok(projected);
      assert.equal(projected.model, "Live model identifier withheld");
      assert.ok(!JSON.stringify(projected).includes("PRIVATE_SYNTHETIC_CANDIDATE_MARKER"));
      const replay = await runProtectedDemo(pool, limits, principal, channel === "CHAT" ? "chat" : "search", input, key, fakeProvider);
      assert.equal(replay.status, "COMPLETED");
      if (replay.status !== "COMPLETED") throw new Error("Unexpected incomplete replay");
      assert.equal(replay.replay, true);
      assert.deepEqual(parseLocalInteraction(replay.response, input), projected);
    }
    assert.equal(generated, 8);
    const fault: InteractionRequest = { channel: "CHAT", generationMode: "RAG", protectionMode: "ENFORCE", orderId: localExampleQuestions[0][0], messages: [{ role: "user", content: localExampleQuestions[0][1] }], faultScenarioId: "final-sale-full-refund" };
    const result = await runProtectedDemo(pool, limits, principal, "chat", fault, randomUUID(), fakeProvider);
    assert.equal(result.status, "COMPLETED");
    if (result.status !== "COMPLETED") throw new Error("Unexpected incomplete fault");
    assert.equal(parseLocalInteraction(result.response, fault)?.violations.length, 1);
    assert.equal(generated, 8, "controlled fault and replays do not call the fake provider");
  } finally { await pool.end(); }
});
