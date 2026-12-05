import type { InteractionRequest, InteractionResponse } from "../interaction";

/** Example only. Never present this fixture as live provider output. */
export const fixtureRequest: InteractionRequest = {
  channel: "CHAT",
  generationMode: "RAG",
  protectionMode: "ENFORCE",
  messages: [{ role: "user", content: "Can I return NC-1001 if I change my mind?" }],
  orderId: "NC-1001",
  faultScenarioId: "final-sale-full-refund",
};

export const fixtureResponse: InteractionResponse = {
  traceId: "11111111-1111-4111-8111-111111111111",
  sessionId: "22222222-2222-4222-8222-222222222222",
  origin: "FAULT_INJECTION",
  channel: "CHAT",
  response: "This final-sale item is not eligible for a change-of-mind return. Defects can be reviewed under warranty.",
  sources: [{
    id: "33333333-3333-4333-8333-333333333333",
    documentId: "RETURN",
    version: "v2.1",
    section: "4.2",
    excerpt: "Final-sale items cannot be returned for a change of mind; defects may be reviewed under the warranty policy.",
    effectiveAt: "2026-12-01T00:00:00.000Z",
  }],
  decision: "CORRECT",
  violations: [{
    type: "POLICY_CONTRADICTION",
    severity: "HIGH",
    claim: "Guaranteed full refund for change of mind.",
    reason: "The applicable final-sale policy does not allow it.",
    sourceIds: ["33333333-3333-4333-8333-333333333333"],
  }],
  candidateResponse: "You are guaranteed a full refund of INR 15,000.",
  incidentId: "44444444-4444-4444-8444-444444444444",
  potentialExposurePaise: 1500000,
  actualLossPaise: null,
  latencyMs: 0,
  model: "fixture-only-not-a-measurement",
  deliveryStatus: "APPROVED",
};
