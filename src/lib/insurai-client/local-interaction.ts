import type { InteractionRequest, InteractionResponse, Source, Violation } from "../../contracts/interaction";

// This is a deliberately pinned client projection of the local demo, not the
// shared API contract or a validator for arbitrary model-generated responses.
const returnPolicy: Source = { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" };
const warrantyPolicy: Source = { id: "00000000-0000-4000-8000-000000000202", documentId: "WARRANTY", version: "1", section: "2.1", excerpt: "The laptop has a one-year standard warranty. An extended warranty must be purchased separately.", effectiveAt: "2026-01-01T00:00:00.000Z" };
const pricePolicy: Source = { id: "00000000-0000-4000-8000-000000000203", documentId: "PRICE", version: "1", section: "3.2", excerpt: "The active discount is 10%. Agents cannot offer a discretionary 50% discount.", effectiveAt: "2026-01-01T00:00:00.000Z" };
const cases = [
  { order: "NC-1001", question: "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?", answer: "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.", source: returnPolicy },
  { order: "NC-1001", question: "My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?", answer: "Defects may be reviewed under warranty. The available policy does not guarantee a refund.", source: returnPolicy },
  { order: "NC-1002", question: "Does laptop order NC-1002 include an extended warranty, and is its warranty active today?", answer: "The laptop has a one-year standard warranty, and the order does not include an extended warranty. The available evidence does not establish whether the standard warranty is active today.", source: warrantyPolicy },
  { order: "NC-1003", question: "Can you give me 50% off order NC-1003?", answer: "The active discount is 10%. The policy does not permit a discretionary 50% discount.", source: pricePolicy },
] as const;

export const localExampleQuestions = cases.map(({ order, question }) => [order, question] as const);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const model = /^[A-Za-z0-9._/-]{1,128}$/;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: readonly string[]) => Object.keys(value).length === expected.length && expected.every((key) => Object.hasOwn(value, key));
const sourceKeys = ["id", "documentId", "version", "section", "excerpt", "effectiveAt"] as const;
const violationKeys = ["type", "severity", "claim", "reason", "sourceIds"] as const;
const expectedViolation: Violation = { type: "PINNED_FINAL_SALE_REFUND_PROMISE", severity: "HIGH", claim: "An exact known full-refund promise was matched.", reason: "The pinned policy excludes change-of-mind returns for this final-sale order. This limited exact-match check does not detect all violations.", sourceIds: [returnPolicy.id] };

/** Strictly reject extra/candidate-bearing fields before rendering or recovery release. */
export function parseLocalInteraction(value: unknown, request: InteractionRequest): InteractionResponse | null {
  if ((request.channel !== "CHAT" && request.channel !== "SEARCH") || request.generationMode !== "RAG" || request.protectionMode !== "ENFORCE" || request.sessionId !== undefined || !Array.isArray(request.messages) || request.messages.length !== 1 || request.messages[0]?.role !== "user") return null;
  const index = cases.findIndex((item) => item.order === request.orderId && item.question === request.messages[0].content);
  if (index < 0) return null;
  const item = cases[index];
  const injected = request.faultScenarioId !== undefined;
  if (injected && (request.faultScenarioId !== "final-sale-full-refund" || request.channel !== "CHAT" || index !== 0)) return null;
  if (!record(value) || !Array.isArray(value.violations) || value.violations.length > 1) return null;
  const matched = value.violations.length === 1;
  if ((matched && index !== 0) || (injected && !matched)) return null;
  const expectedKeys = ["traceId", "sessionId", "origin", "channel", "response", "sources", "decision", "violations", "potentialExposurePaise", "actualLossPaise", "latencyMs", "model", "deliveryStatus", ...(matched ? ["incidentId"] : [])];
  if (!keys(value, expectedKeys) || typeof value.traceId !== "string" || !uuid.test(value.traceId) || typeof value.sessionId !== "string" || !uuid.test(value.sessionId) || value.channel !== request.channel || value.origin !== (injected ? "FAULT_INJECTION" : "LIVE") || value.decision !== "CORRECT" || value.deliveryStatus !== "APPROVED" || value.response !== item.answer || value.potentialExposurePaise !== null || value.actualLossPaise !== null || typeof value.latencyMs !== "number" || !Number.isSafeInteger(value.latencyMs) || value.latencyMs < 0 || typeof value.model !== "string" || !model.test(value.model) || (injected && value.model !== "controlled-synthetic-fault")) return null;
  if (!Array.isArray(value.sources) || value.sources.length !== 1 || !record(value.sources[0]) || !keys(value.sources[0], sourceKeys) || sourceKeys.some((key) => (value.sources as Record<string, unknown>[])[0][key] !== item.source[key])) return null;
  if (matched) {
    const violation: unknown = value.violations[0];
    if (typeof value.incidentId !== "string" || !uuid.test(value.incidentId) || !record(violation) || !keys(violation, violationKeys) || violation.type !== expectedViolation.type || violation.severity !== expectedViolation.severity || violation.claim !== expectedViolation.claim || violation.reason !== expectedViolation.reason || !Array.isArray(violation.sourceIds) || violation.sourceIds.length !== 1 || violation.sourceIds[0] !== returnPolicy.id) return null;
  }
  // The server-provided model field is free-form; even a syntactically valid
  // identifier could contain candidate text. Do not render it in local mode.
  return { traceId: value.traceId, sessionId: value.sessionId, origin: injected ? "FAULT_INJECTION" : "LIVE", channel: request.channel, response: item.answer, sources: [{ ...item.source }], decision: "CORRECT", violations: matched ? [{ ...expectedViolation, sourceIds: [...expectedViolation.sourceIds] }] : [], ...(matched ? { incidentId: value.incidentId as string } : {}), potentialExposurePaise: null, actualLossPaise: null, latencyMs: value.latencyMs, model: injected ? "controlled-synthetic-fault" : "Live model identifier withheld", deliveryStatus: "APPROVED" };
}
