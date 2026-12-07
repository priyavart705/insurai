import assert from "node:assert/strict";
import test from "node:test";
import { api, ClientError } from "./api";
import { parseLocalDetected, parseLocalRadar } from "./local-radar-validation";

const id = "11111111-1111-4111-8111-111111111111";
const trace = "22222222-2222-4222-8222-222222222222";
const item = () => ({ id, traceId: trace, createdAt: "2026-06-01T10:00:00.000Z", channel: "CHAT", origin: "FAULT_INJECTION", decision: "CORRECT", deliveryStatus: "APPROVED", orderId: null, potentialExposurePaise: null, actualLossPaise: null });
const radar = () => ({ origin: "FAULT_INJECTION", totalInteractions: 1, totalIncidents: 1, byChannel: { CHAT: 1, SEARCH: 0, VOICE: 0 }, byDecision: { ALLOW: 0, CORRECT: 1, BLOCK: 0, ESCALATE: 0 }, byDeliveryStatus: { NOT_DELIVERED: 0, APPROVED: 1, DELIVERED: 0, UNKNOWN: 0 }, potentialExposurePaise: 0, unknownExposureCount: 1, actualLossPaise: 0, unknownLossCount: 1, incidents: [item()], nextCursor: null });
const detail = () => ({ incident: { ...item(), orderId: "NC-1001" }, model: "controlled-synthetic-fault", configVersion: "local-bounded-substitution-refund-review-v2", latencyMs: 3, approvedResponse: "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.", order: { reference: "NC-1001", product: "Final-sale headphones", amountPaise: 1_500_000, finalSale: true, defectWarrantyReview: true }, source: { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" }, retrievedAt: "2026-06-01T10:00:00.000Z" });

test("radar accepts validated counts and summaries while preserving unknowns", () => {
  const good = radar(); assert.deepEqual(parseLocalRadar(good, "FAULT_INJECTION"), good);
  for (const bad of [
    { ...good, candidate: "PRIVATE" }, { ...good, origin: "LIVE" }, { ...good, totalInteractions: -1 },
    { ...good, byChannel: { ...good.byChannel, CHAT: 2 } }, { ...good, unknownLossCount: 2 },
    { ...good, incidents: [{ ...item(), channel: "PRIVATE" }] }, { ...good, incidents: [{ ...item(), candidate: "PRIVATE" }] },
    { ...good, incidents: [item(), item()], totalInteractions: 2, totalIncidents: 2, byChannel: { ...good.byChannel, CHAT: 2 }, byDecision: { ...good.byDecision, CORRECT: 2 }, byDeliveryStatus: { ...good.byDeliveryStatus, APPROVED: 2 } },
    { ...good, nextCursor: id }, { ...good, incidents: [{ ...item(), createdAt: "2026-02-30T10:00:00.000Z" }] },
  ]) assert.equal(parseLocalRadar(bad, "FAULT_INJECTION"), null);
  assert.equal(parseLocalRadar(good, "LIVE"), null);
  assert.equal(parseLocalRadar(good, "FAULT_INJECTION", id), null);
});

test("detail requires pinned evidence and withholds live model identifiers", () => {
  const good = detail(); assert.deepEqual(parseLocalDetected(good, id), good);
  const live = { ...good, incident: { ...good.incident, origin: "LIVE" }, model: "PRIVATE_CANDIDATE" };
  assert.equal(parseLocalDetected(live, id)?.model, "Live model identifier withheld");
  for (const bad of [
    { ...good, candidate: "PRIVATE" }, { ...good, approvedResponse: "PRIVATE" }, { ...good, source: { ...good.source, excerpt: "PRIVATE" } },
    { ...good, source: { ...good.source, candidate: "PRIVATE" } }, { ...good, order: { ...good.order, amountPaise: 0 } },
    { ...good, incident: { ...good.incident, deliveryStatus: "DELIVERED" } }, { ...good, model: "other" },
    { ...good, configVersion: "unknown" }, { ...good, latencyMs: -1 }, { ...good, retrievedAt: "2026-02-30T10:00:00.000Z" },
  ]) assert.equal(parseLocalDetected(bad, id), null);
  assert.equal(parseLocalDetected(good, trace), null);
});

test("read endpoints validate responses and never expose server error bodies", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => Response.json(String(url).endsWith("/radar") ? radar() : detail());
    assert.deepEqual(await api.localRadar("FAULT_INJECTION", undefined, { key: "read" }), radar());
    assert.deepEqual(await api.localDetected(id, { key: "read" }), detail());
    globalThis.fetch = async () => Response.json({ ...detail(), candidate: "PRIVATE" });
    await assert.rejects(api.localDetected(id, { key: "read" }), (e: unknown) => e instanceof ClientError && e.code === "INVALID_RESPONSE" && !e.message.includes("PRIVATE"));
    globalThis.fetch = async () => Response.json({ error: { message: "PRIVATE" } }, { status: 503 });
    for (const action of [() => api.localRadar("LIVE", undefined, { key: "read" }), () => api.localDetected(id, { key: "read" })]) await assert.rejects(action(), (e: unknown) => e instanceof ClientError && e.code === "LOCAL_UNAVAILABLE" && !e.message.includes("PRIVATE"));
  } finally { globalThis.fetch = original; }
});
