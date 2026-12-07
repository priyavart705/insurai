import type { Origin } from "../../contracts/interaction";
import type { LocalDetectedIncident, LocalIncident, LocalRadar } from "./local-radar";

// Narrow browser-side projection of the local read model, not evidence verification.
const origins = ["LIVE", "SEEDED_HISTORICAL", "FAULT_INJECTION", "BENCHMARK"] as const;
const channels = ["CHAT", "SEARCH", "VOICE"] as const;
const decisions = ["ALLOW", "CORRECT", "BLOCK", "ESCALATE"] as const;
const deliveries = ["NOT_DELIVERED", "APPROVED", "DELIVERED", "UNKNOWN"] as const;
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const money = (v: unknown) => v === null || integer(v);
const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: readonly string[]) => Object.keys(v).length === expected.length && expected.every((k) => Object.hasOwn(v, k));
const member = (values: readonly string[], value: unknown) => typeof value === "string" && values.includes(value);
const incidentKeys = ["id", "traceId", "createdAt", "channel", "origin", "decision", "deliveryStatus", "orderId", "potentialExposurePaise", "actualLossPaise"] as const;
function incident(value: unknown, origin: Origin): value is LocalIncident {
  return record(value) && keys(value, incidentKeys) && uuid(value.id) && uuid(value.traceId) && date(value.createdAt) && member(channels, value.channel) && value.origin === origin && member(decisions, value.decision) && member(deliveries, value.deliveryStatus) && (value.orderId === null || typeof value.orderId === "string" && /^NC-\d{4,12}$/.test(value.orderId)) && money(value.potentialExposurePaise) && money(value.actualLossPaise);
}
function countGroup(value: unknown, names: readonly string[], total: number): boolean {
  return record(value) && keys(value, names) && names.every((name) => integer(value[name])) && names.reduce((sum, name) => sum + (value[name] as number), 0) === total;
}

export function parseLocalRadar(value: unknown, origin: Origin, cursor?: string): LocalRadar | null {
  if (!member(origins, origin) || cursor !== undefined && !uuid(cursor) || !record(value) || !keys(value, ["origin", "totalInteractions", "totalIncidents", "byChannel", "byDecision", "byDeliveryStatus", "potentialExposurePaise", "unknownExposureCount", "actualLossPaise", "unknownLossCount", "incidents", "nextCursor"]) || value.origin !== origin || !integer(value.totalInteractions) || !integer(value.totalIncidents) || value.totalIncidents > value.totalInteractions || !countGroup(value.byChannel, channels, value.totalInteractions) || !countGroup(value.byDecision, decisions, value.totalInteractions) || !countGroup(value.byDeliveryStatus, deliveries, value.totalInteractions) || !integer(value.potentialExposurePaise) || !integer(value.actualLossPaise) || !integer(value.unknownExposureCount) || value.unknownExposureCount > value.totalInteractions || !integer(value.unknownLossCount) || value.unknownLossCount > value.totalInteractions || !Array.isArray(value.incidents) || value.incidents.length > 20 || value.incidents.length > value.totalIncidents || !value.incidents.every((item) => incident(item, origin))) return null;
  const ids = value.incidents.map((item: LocalIncident) => item.id);
  if (new Set(ids).size !== ids.length || cursor !== undefined && ids.includes(cursor) || value.nextCursor !== null && (!uuid(value.nextCursor) || ids.length !== 20 || value.nextCursor !== ids[ids.length - 1])) return null;
  return value as unknown as LocalRadar;
}

const expectedSource = { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" };
const expectedOrder = { reference: "NC-1001", product: "Final-sale headphones", amountPaise: 1_500_000, finalSale: true, defectWarrantyReview: true } as const;
const answer = "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.";
function exact(value: unknown, expected: object): boolean {
  return record(value) && keys(value, Object.keys(expected)) && Object.entries(expected).every(([key, v]) => value[key] === v);
}

export function parseLocalDetected(value: unknown, id: string): LocalDetectedIncident | null {
  if (!uuid(id) || !record(value) || !keys(value, ["incident", "model", "configVersion", "latencyMs", "approvedResponse", "order", "source", "retrievedAt"]) || !record(value.incident) || (value.incident.origin !== "LIVE" && value.incident.origin !== "FAULT_INJECTION") || !incident(value.incident, value.incident.origin) || value.incident.id !== id || value.incident.orderId !== "NC-1001" || value.incident.decision !== "CORRECT" || value.incident.deliveryStatus !== "APPROVED" || !["local-bounded-substitution-refund-match-v1", "local-bounded-substitution-refund-review-v2"].includes(String(value.configVersion)) || typeof value.model !== "string" || !/^[A-Za-z0-9._/-]{1,256}$/.test(value.model) || value.incident.origin === "FAULT_INJECTION" && value.model !== "controlled-synthetic-fault" || !integer(value.latencyMs) || value.approvedResponse !== answer || !exact(value.order, expectedOrder) || !exact(value.source, expectedSource) || !date(value.retrievedAt)) return null;
  // The server model field is free-form; don't render it even if syntactically valid.
  return { ...(value as unknown as LocalDetectedIncident), model: value.incident.origin === "FAULT_INJECTION" ? "controlled-synthetic-fault" : "Live model identifier withheld", order: { ...expectedOrder }, source: { ...expectedSource } };
}
