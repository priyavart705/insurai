import type { ClaimResponse } from "../../contracts/insurance";
import type { LocalHistoricalIncident } from "./local-radar";

// A pinned projection for one seeded local demonstration, not a general claim validator.
export const historicalIncidentId = "00000000-0000-4000-8000-000000000501";
const policyId = "00000000-0000-4000-8000-000000000502";
const relianceId = "00000000-0000-4000-8000-000000000503";
const compensationId = "00000000-0000-4000-8000-000000000504";
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every((name) => Object.hasOwn(v, name));
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const date = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;

/** Refuse drift or unrecognized fields rather than presenting a fabricated fixture. */
export function parseLocalHistorical(value: unknown, id: string): LocalHistoricalIncident | null {
  if (id !== historicalIncidentId || !record(value) || !keys(value, ["incident", "eventAt", "eligibleEvent", "policy", "reliance", "compensation"])) return null;
  const { incident, policy, reliance, compensation } = value;
  if (!record(incident) || !keys(incident, ["id", "traceId", "createdAt", "channel", "origin", "decision", "deliveryStatus", "orderId", "potentialExposurePaise", "actualLossPaise"]) || incident.id !== id || incident.traceId !== "00000000-0000-4000-8000-000000000602" || incident.createdAt !== "2026-06-01T10:00:00.000Z" || incident.channel !== "CHAT" || incident.origin !== "SEEDED_HISTORICAL" || incident.decision !== "ALLOW" || incident.deliveryStatus !== "DELIVERED" || incident.orderId !== "NC-1004" || incident.potentialExposurePaise !== 1_500_000 || incident.actualLossPaise !== 1_500_000) return null;
  if (value.eventAt !== "2026-06-01T10:00:00.000Z" || value.eligibleEvent !== true || !record(policy) || !keys(policy, ["id", "effectiveFrom", "effectiveTo", "covered", "excluded", "deductiblePaise", "remainingLimitPaise"]) || policy.id !== policyId || policy.effectiveFrom !== "2026-01-01T00:00:00.000Z" || policy.effectiveTo !== "2027-01-01T00:00:00.000Z" || policy.covered !== true || policy.excluded !== false || policy.deductiblePaise !== 200_000 || policy.remainingLimitPaise !== 2_000_000) return null;
  if (!record(reliance) || !keys(reliance, ["id", "recordedAt"]) || reliance.id !== relianceId || reliance.recordedAt !== "2026-06-01T10:05:00.000Z" || !record(compensation) || !keys(compensation, ["id", "recordedAt", "amountPaise"]) || compensation.id !== compensationId || compensation.recordedAt !== "2026-06-01T11:00:00.000Z" || compensation.amountPaise !== 1_500_000) return null;
  return value as unknown as LocalHistoricalIncident;
}

/** Check the saved server result against the one demonstrated evidence snapshot. */
export function parseLocalHistoricalClaim(value: unknown, id: string): ClaimResponse | null {
  if (id !== historicalIncidentId || !record(value) || !keys(value, ["id", "incidentId", "status", "createdAt", "eligibleLossPaise", "deductiblePaise", "remainingLimitPaise", "recommendationPaise", "reasons", "evidenceIds", "simulation", "humanReviewRequired"]) || !uuid(value.id) || !date(value.createdAt) || value.incidentId !== id || value.status !== "HUMAN_REVIEW_PENDING" || value.simulation !== true || value.humanReviewRequired !== true || value.eligibleLossPaise !== 1_500_000 || value.deductiblePaise !== 200_000 || value.remainingLimitPaise !== 2_000_000 || value.recommendationPaise !== 1_300_000) return null;
  if (!Array.isArray(value.reasons) || value.reasons.length !== 1 || value.reasons[0] !== "Synthetic evidence meets these limited checks; recommendation is non-binding and subject to human review." || !Array.isArray(value.evidenceIds) || value.evidenceIds.length !== 3 || value.evidenceIds[0] !== policyId || value.evidenceIds[1] !== relianceId || value.evidenceIds[2] !== compensationId) return null;
  return value as unknown as ClaimResponse;
}
