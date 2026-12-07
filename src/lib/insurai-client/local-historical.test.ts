import assert from "node:assert/strict";
import test from "node:test";
import { api, ClientError } from "./api";
import { historicalIncidentId, parseLocalHistorical, parseLocalHistoricalClaim } from "./local-historical";

const policyId = "00000000-0000-4000-8000-000000000502";
const relianceId = "00000000-0000-4000-8000-000000000503";
const compensationId = "00000000-0000-4000-8000-000000000504";
const historical = () => ({
  incident: { id: historicalIncidentId, traceId: "00000000-0000-4000-8000-000000000602", createdAt: "2026-06-01T10:00:00.000Z", channel: "CHAT", origin: "SEEDED_HISTORICAL", decision: "ALLOW", deliveryStatus: "DELIVERED", orderId: "NC-1004", potentialExposurePaise: 1_500_000, actualLossPaise: 1_500_000 },
  eventAt: "2026-06-01T10:00:00.000Z", eligibleEvent: true,
  policy: { id: policyId, effectiveFrom: "2026-01-01T00:00:00.000Z", effectiveTo: "2027-01-01T00:00:00.000Z", covered: true, excluded: false, deductiblePaise: 200_000, remainingLimitPaise: 2_000_000 },
  reliance: { id: relianceId, recordedAt: "2026-06-01T10:05:00.000Z" }, compensation: { id: compensationId, recordedAt: "2026-06-01T11:00:00.000Z", amountPaise: 1_500_000 },
});
const claim = () => ({ id: "11111111-1111-4111-8111-111111111111", incidentId: historicalIncidentId, status: "HUMAN_REVIEW_PENDING", createdAt: "2026-12-07T10:00:00.000Z", eligibleLossPaise: 1_500_000, deductiblePaise: 200_000, remainingLimitPaise: 2_000_000, recommendationPaise: 1_300_000, reasons: ["Synthetic evidence meets these limited checks; recommendation is non-binding and subject to human review."], evidenceIds: [policyId, relianceId, compensationId], simulation: true, humanReviewRequired: true });

test("accept only the pinned historical snapshot and reject changed or extra evidence", () => {
  const good = historical();
  assert.deepEqual(parseLocalHistorical(good, historicalIncidentId), good);
  const bad = [{ ...good, candidate: "PRIVATE_CANDIDATE" }, { ...good, incident: { ...good.incident, origin: "LIVE" } }, { ...good, incident: { ...good.incident, deliveryStatus: "APPROVED" } }, { ...good, policy: { ...good.policy, deductiblePaise: 0 } }, { ...good, compensation: { ...good.compensation, recordedAt: "PRIVATE_CANDIDATE" } }, { ...good, reliance: { ...good.reliance, extra: "PRIVATE_CANDIDATE" } }];
  for (const value of bad) assert.equal(parseLocalHistorical(value, historicalIncidentId), null);
  assert.equal(parseLocalHistorical(good, "other"), null);
});

test("accept only the matching simulated recommendation and reject inconsistent results", () => {
  const good = claim();
  assert.deepEqual(parseLocalHistoricalClaim(good, historicalIncidentId), good);
  const bad = [{ ...good, response: "PRIVATE_CANDIDATE" }, { ...good, reasons: ["PRIVATE_CANDIDATE"] }, { ...good, recommendationPaise: 1_400_000 }, { ...good, evidenceIds: [policyId] }, { ...good, status: "INELIGIBLE" }, { ...good, humanReviewRequired: false }, { ...good, createdAt: "2026-02-30T10:00:00.000Z" }, { ...good, id: "bad" }];
  for (const value of bad) assert.equal(parseLocalHistoricalClaim(value, historicalIncidentId), null);
});

test("client uses authenticated local paths, reuses key, and sanitizes errors", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; key: string; body: unknown }[] = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({ path: String(url), key: (options?.headers as Record<string, string>)["Idempotency-Key"], body: JSON.parse(String(options?.body)) });
      return Response.json(String(url).endsWith("/historical") ? historical() : claim());
    };
    assert.deepEqual(await api.localHistorical(historicalIncidentId, { key: "read" }), historical());
    assert.deepEqual(await api.localHistoricalClaim(historicalIncidentId, { key: "same" }), claim());
    assert.deepEqual(await api.localHistoricalClaim(historicalIncidentId, { key: "same" }), claim());
    assert.deepEqual(calls.map(({ path, key }) => [path, key]), [["/api/insurai/local/historical", "read"], ["/api/insurai/claims", "same"], ["/api/insurai/claims", "same"]]);
    assert.deepEqual(calls[1].body, { incidentId: historicalIncidentId });
    globalThis.fetch = async () => Response.json({ ...claim(), reasons: ["PRIVATE_CANDIDATE"] });
    await assert.rejects(api.localHistoricalClaim(historicalIncidentId, { key: "same" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE" && !error.message.includes("PRIVATE_CANDIDATE"));
    globalThis.fetch = async () => Response.json({ error: { message: "PRIVATE_CANDIDATE" } }, { status: 503 });
    for (const action of [() => api.localHistorical(historicalIncidentId, { key: "read" }), () => api.localHistoricalClaim(historicalIncidentId, { key: "same" })]) await assert.rejects(action(), (error: unknown) => error instanceof ClientError && error.code === "LOCAL_UNAVAILABLE" && !error.message.includes("PRIVATE_CANDIDATE"));
  } finally { globalThis.fetch = original; }
});
