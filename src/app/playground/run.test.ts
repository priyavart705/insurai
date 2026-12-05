import assert from "node:assert/strict";
import test from "node:test";
import { fixtureRequest, fixtureResponse } from "../../contracts/fixtures/interaction";
import { api, ClientError } from "../../lib/insurai-client/api";
import { createExampleSlot, createLiveSlots } from "./run";

test("comparison snapshots one question and order across three independently keyed modes", () => {
  let sequence = 0;
  const slots = createLiveSlots({ channel: "CHAT", query: "  Can I return it?  ", order: "NC-1001", compare: true, fault: true }, () => `key-${++sequence}`);
  assert.deepEqual(slots.map((slot) => [slot.request.generationMode, slot.request.protectionMode]), [["BASIC", "OFF"], ["RAG", "MONITOR"], ["RAG", "ENFORCE"]]);
  assert.deepEqual(slots.map((slot) => slot.key), ["key-1", "key-2", "key-3"]);
  for (const slot of slots) {
    assert.equal(slot.state, "loading");
    assert.equal(slot.fixture, false);
    assert.deepEqual(slot.request.messages, [{ role: "user", content: "Can I return it?" }]);
    assert.equal(slot.request.orderId, "NC-1001");
    assert.equal(slot.request.faultScenarioId, "final-sale-full-refund");
  }
});

test("search always starts as protected RAG and omits optional context", () => {
  const [slot] = createLiveSlots({ channel: "SEARCH", query: "Warranty?", order: "", compare: true, fault: false }, () => "search-key");
  assert.equal(slot.request.channel, "SEARCH");
  assert.equal(slot.request.generationMode, "RAG");
  assert.equal(slot.request.protectionMode, "ENFORCE");
  assert.equal(slot.request.orderId, undefined);
  assert.equal(slot.request.faultScenarioId, undefined);
});

test("static example keeps its own fixed request and cannot be mistaken for a live run", () => {
  const slot = createExampleSlot();
  assert.equal(slot.fixture, true);
  assert.equal(slot.request, fixtureRequest);
  assert.equal(slot.result, fixtureResponse);
  assert.equal(slot.request.channel, "CHAT");
  assert.equal(slot.request.orderId, "NC-1001");
  assert.ok(slot.request.faultScenarioId);
});

test("failed comparison slot can retry its original request and idempotency key", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; body: string | undefined; key: string }[] = [];
  const slots = createLiveSlots({ channel: "CHAT", query: "Warranty?", order: "NC-1002", compare: true, fault: false }, (() => { let n = 0; return () => `key-${++n}`; })());
  globalThis.fetch = async (url, options) => {
    const key = (options?.headers as Record<string, string>)["Idempotency-Key"];
    calls.push({ path: String(url), body: options?.body as string | undefined, key });
    if (key === "key-2" && calls.filter((call) => call.key === key).length === 1) return Response.json({ error: { message: "Unavailable", code: "UNAVAILABLE", retryable: true } }, { status: 503 });
    return Response.json({ ...fixtureResponse, candidateResponse: undefined });
  };
  try {
    const results = await Promise.allSettled(slots.map((slot) => api.interact(slot.request, { key: slot.key })));
    assert.deepEqual(results.map((result) => result.status), ["fulfilled", "rejected", "fulfilled"]);
    if (results[1].status !== "rejected") throw new Error("Expected partial failure");
    assert.ok(results[1].reason instanceof ClientError);
    await api.interact(slots[1].request, { key: slots[1].key });
    const retried = calls.filter((call) => call.key === "key-2");
    assert.equal(retried.length, 2);
    assert.equal(retried[0].path, "/api/insurai/chat");
    assert.equal(retried[0].body, retried[1].body);
  } finally { globalThis.fetch = original; }
});
