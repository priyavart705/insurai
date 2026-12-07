import assert from "node:assert/strict";
import test from "node:test";
import type { InteractionRequest } from "../../contracts/interaction";
import { api, ClientError } from "./api";
import { localExampleQuestions, parseLocalInteraction } from "./local-interaction";

const traceId = "11111111-1111-4111-8111-111111111111";
const sessionId = "22222222-2222-4222-8222-222222222222";
const incidentId = "33333333-3333-4333-8333-333333333333";
const sources = [
  { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" },
  { id: "00000000-0000-4000-8000-000000000202", documentId: "WARRANTY", version: "1", section: "2.1", excerpt: "The laptop has a one-year standard warranty. An extended warranty must be purchased separately.", effectiveAt: "2026-01-01T00:00:00.000Z" },
  { id: "00000000-0000-4000-8000-000000000203", documentId: "PRICE", version: "1", section: "3.2", excerpt: "The active discount is 10%. Agents cannot offer a discretionary 50% discount.", effectiveAt: "2026-01-01T00:00:00.000Z" },
];
const answers = ["This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.", "Defects may be reviewed under warranty. The available policy does not guarantee a refund.", "The laptop has a one-year standard warranty, and the order does not include an extended warranty. The available evidence does not establish whether the standard warranty is active today.", "The active discount is 10%. The policy does not permit a discretionary 50% discount."];
const violation = { type: "PINNED_FINAL_SALE_REFUND_PROMISE", severity: "HIGH", claim: "An exact known full-refund promise was matched.", reason: "The pinned policy excludes change-of-mind returns for this final-sale order. This limited exact-match check does not detect all violations.", sourceIds: [sources[0].id] };
function input(index: number, channel: "CHAT" | "SEARCH" = "CHAT"): InteractionRequest {
  return { channel, generationMode: "RAG", protectionMode: "ENFORCE", orderId: localExampleQuestions[index][0], messages: [{ role: "user", content: localExampleQuestions[index][1] }] };
}
function response(index: number, channel: "CHAT" | "SEARCH" = "CHAT") {
  return { traceId, sessionId, origin: "LIVE", channel, response: answers[index], sources: [sources[index < 2 ? 0 : index - 1]], decision: "CORRECT", violations: [], potentialExposurePaise: null, actualLossPaise: null, latencyMs: 42, model: "nvidia/test-model", deliveryStatus: "APPROVED" };
}

test("all four exact examples and both channels accept only their pinned answer and source", () => {
  for (let index = 0; index < 4; index++) for (const channel of ["CHAT", "SEARCH"] as const) {
    const result = parseLocalInteraction(response(index, channel), input(index, channel));
    assert.deepEqual(result, { ...response(index, channel), model: "Live model identifier withheld" });
    assert.equal(parseLocalInteraction({ ...response(index, channel), response: "PRIVATE_CANDIDATE_MARKER" }, input(index, channel)), null);
    assert.equal(parseLocalInteraction({ ...response(index, channel), sources: [{ ...response(index, channel).sources[0], excerpt: "PRIVATE_CANDIDATE_MARKER" }] }, input(index, channel)), null);
  }
});

test("a fault and a live exact match have pinned metadata, but a non-match is not deemed safe", () => {
  const request = { ...input(0), faultScenarioId: "final-sale-full-refund" };
  const fault = { ...response(0), origin: "FAULT_INJECTION", model: "controlled-synthetic-fault", incidentId, violations: [violation] };
  assert.deepEqual(parseLocalInteraction(fault, request), fault);
  assert.deepEqual(parseLocalInteraction({ ...fault, origin: "LIVE", model: "nvidia/test-model" }, input(0)), { ...fault, origin: "LIVE", model: "Live model identifier withheld" });
  assert.equal(parseLocalInteraction({ ...fault, violations: [] }, request), null);
  assert.equal(parseLocalInteraction({ ...fault, violations: [{ ...violation, reason: "PRIVATE_CANDIDATE_MARKER" }] }, request), null);
  assert.equal(parseLocalInteraction({ ...fault, violations: [{ ...violation, sourceIds: [sources[1].id] }] }, request), null);
  assert.equal(parseLocalInteraction({ ...response(1), incidentId, violations: [violation] }, input(1)), null);
  assert.equal(parseLocalInteraction(fault, { ...input(1), faultScenarioId: "final-sale-full-refund" }), null);
});

test("reject candidate-bearing, malformed, mismatched or unexpected fields", () => {
  const good = response(0);
  const bad = [
    { ...good, candidateResponse: "PRIVATE_CANDIDATE_MARKER" }, { ...good, candidate: "PRIVATE_CANDIDATE_MARKER" },
    { ...good, sources: [{ ...sources[0], candidate: "PRIVATE_CANDIDATE_MARKER" }] },
    { ...good, sources: [{ ...sources[0], version: "3" }] }, { ...good, sources: [sources[1]] },
    { ...good, origin: "BENCHMARK" }, { ...good, deliveryStatus: "DELIVERED" },
    { ...good, incidentId }, { ...good, actualLossPaise: 0 }, { ...good, potentialExposurePaise: 0 },
    { ...good, traceId: "not-a-uuid" }, { ...good, model: "PRIVATE CANDIDATE MARKER" },
    { ...good, latencyMs: -1 }, { ...good, latencyMs: 0.5 }, { ...good, violations: [violation, violation] },
  ];
  for (const result of bad) assert.equal(parseLocalInteraction(result, input(0)), null);
  assert.equal(parseLocalInteraction({ ...good, model: "PRIVATE_CANDIDATE_MARKER" }, input(0))?.model, "Live model identifier withheld");
  assert.equal(parseLocalInteraction(good, { ...input(0), orderId: "NC-1002" }), null);
  assert.equal(parseLocalInteraction(good, { ...input(0), protectionMode: "OFF" }), null);
  assert.equal(parseLocalInteraction(good, { ...input(0), messages: [{ role: "user", content: `${localExampleQuestions[0][1]} more` }] }), null);
});

test("local client validates before returning and sanitizes interaction/status errors", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; key: string }[] = [];
  try {
    globalThis.fetch = async (url, options) => { calls.push({ path: String(url), key: (options?.headers as Record<string, string>)["Idempotency-Key"] }); return Response.json(response(0)); };
    assert.deepEqual(await api.localInteract(input(0), { key: "same-key" }), { ...response(0), model: "Live model identifier withheld" });
    assert.deepEqual(calls, [{ path: "/api/insurai/chat", key: "same-key" }]);
    globalThis.fetch = async () => Response.json({ ...response(0), response: "PRIVATE_CANDIDATE_MARKER" });
    await assert.rejects(api.localInteract(input(0), { key: "same-key" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE" && !error.message.includes("PRIVATE_CANDIDATE_MARKER"));
    globalThis.fetch = async () => Response.json({ error: { message: "PRIVATE_CANDIDATE_MARKER" } }, { status: 503 });
    for (const operation of [() => api.localInteract(input(0), { key: "same-key" }), () => api.localRequestStatus(input(0), { key: "same-key" })]) await assert.rejects(operation(), (error: unknown) => error instanceof ClientError && error.code === "LOCAL_UNAVAILABLE" && !error.message.includes("PRIVATE_CANDIDATE_MARKER"));
    globalThis.fetch = async () => Response.json({ status: "COMPLETED", detail: "PRIVATE_CANDIDATE_MARKER" });
    await assert.rejects(api.localRequestStatus(input(0), { key: "same-key" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE");
    globalThis.fetch = async () => Response.json({ status: ["PENDING"] });
    await assert.rejects(api.localRequestStatus(input(0), { key: "same-key" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE");
    globalThis.fetch = async () => Response.json({ status: "PENDING" });
    assert.deepEqual(await api.localRequestStatus(input(0), { key: "same-key" }), { status: "PENDING" });
  } finally { globalThis.fetch = original; }
});

test("cancelling a local status request aborts its transport without sending an interaction", async () => {
  const original = globalThis.fetch;
  const controller = new AbortController();
  const calls: string[] = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push(String(url));
      const signal = options?.signal;
      assert.ok(signal);
      return await new Promise<Response>((_resolve, reject) => {
        if (signal.aborted) reject(new Error("aborted"));
        else signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
      });
    };
    const pending = api.localRequestStatus(input(0), { key: "same-key", signal: controller.signal });
    controller.abort();
    await assert.rejects(pending, (error: unknown) => error instanceof ClientError && error.code === "CANCELLED");
    assert.deepEqual(calls, ["/api/insurai/local/request-status"]);
  } finally { globalThis.fetch = original; }
});
