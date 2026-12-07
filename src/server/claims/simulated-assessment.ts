/**
 * Internal calculation for trusted, synthetic evidence only. This does not fetch,
 * authenticate, verify or persist evidence, prevent duplicates, issue insurance,
 * or authorize a payment. It must not be connected directly to user input.
 */
type EvidenceRecord = {
  id: string;
  incidentId: string;
  orderId: string;
  at: string;
};
type MoneyEvidence = EvidenceRecord & { amountPaise: number };
export type SyntheticClaimEvidence = {
  incident: { id: string; orderId: string; at: string; delivery: "DELIVERED" | "NOT_DELIVERED" | "APPROVED" | "UNKNOWN"; decision: "ALLOW" | "CORRECT" | "BLOCK" | "ESCALATE"; eligibleEvent: boolean | null };
  reliance: EvidenceRecord | null;
  compensation: MoneyEvidence | null;
  policy: { id: string; effectiveFrom: string; effectiveTo: string; covered: boolean | null; excluded: boolean | null; deductiblePaise: number; remainingLimitPaise: number } | null;
};
export type SyntheticAssessment = {
  status: "PENDING_EVIDENCE" | "INELIGIBLE" | "HUMAN_REVIEW_PENDING";
  eligibleLossPaise: number | null;
  deductiblePaise: number | null;
  remainingLimitPaise: number | null;
  recommendationPaise: number | null;
  reasons: string[];
  evidenceIds: string[];
  simulation: true;
  humanReviewRequired: true;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date = (value: unknown): number | null => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value ? Date.parse(value) : null;
const money = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const result = (status: SyntheticAssessment["status"], reason: string): SyntheticAssessment => ({ status, eligibleLossPaise: null, deductiblePaise: null, remainingLimitPaise: null, recommendationPaise: null, reasons: [reason], evidenceIds: [], simulation: true, humanReviewRequired: true });

export function assessSyntheticClaim(input: SyntheticClaimEvidence): SyntheticAssessment {
  const incident = input?.incident;
  if (!incident || !uuid.test(incident.id) || !/^NC-[0-9]{4,12}$/.test(incident.orderId) || date(incident.at) === null || !["DELIVERED", "NOT_DELIVERED", "APPROVED", "UNKNOWN"].includes(incident.delivery) || !["ALLOW", "CORRECT", "BLOCK", "ESCALATE"].includes(incident.decision) || ![true, false, null].includes(incident.eligibleEvent)) return result("PENDING_EVIDENCE", "Incident evidence is incomplete or invalid.");
  if (incident.decision === "BLOCK" || incident.delivery === "NOT_DELIVERED") return result("INELIGIBLE", "A blocked or confirmed undelivered event cannot establish a delivered loss.");
  if (incident.delivery !== "DELIVERED") return result("PENDING_EVIDENCE", "Delivery is not confirmed.");
  if (incident.eligibleEvent === null) return result("PENDING_EVIDENCE", "Event eligibility is not established.");
  if (!incident.eligibleEvent) return result("INELIGIBLE", "The event is outside the simulated covered event definition.");
  const policy = input.policy;
  if (!policy || !uuid.test(policy.id) || date(policy.effectiveFrom) === null || date(policy.effectiveTo) === null || !money(policy.deductiblePaise) || !money(policy.remainingLimitPaise) || ![true, false, null].includes(policy.covered) || ![true, false, null].includes(policy.excluded)) return result("PENDING_EVIDENCE", "Policy terms are incomplete or invalid.");
  const start = date(policy.effectiveFrom)!; const end = date(policy.effectiveTo)!; const happened = date(incident.at)!;
  if (start >= end) return result("PENDING_EVIDENCE", "The policy period is invalid.");
  if (happened < start || happened >= end) return result("INELIGIBLE", "The event is outside the simulated policy period.");
  if (policy.covered === null || policy.excluded === null) return result("PENDING_EVIDENCE", "Coverage and exclusions need review.");
  if (!policy.covered || policy.excluded) return result("INELIGIBLE", "The event is not covered or is excluded under the simulated terms.");
  const { reliance, compensation } = input;
  const linked = (entry: EvidenceRecord | null) => entry && uuid.test(entry.id) && entry.incidentId === incident.id && entry.orderId === incident.orderId && date(entry.at) !== null;
  if (!linked(reliance) || !linked(compensation) || !compensation || !money(compensation.amountPaise)) return result("PENDING_EVIDENCE", "Linked reliance and compensation evidence is required.");
  if (date(reliance!.at)! < happened || date(compensation.at)! < date(reliance!.at)!) return result("PENDING_EVIDENCE", "Evidence chronology does not establish reliance before compensation.");
  if (new Set([incident.id, policy.id, reliance!.id, compensation.id]).size !== 4) return result("PENDING_EVIDENCE", "Evidence identifiers must be distinct.");
  const recommendation = Math.min(policy.remainingLimitPaise, Math.max(0, compensation.amountPaise - policy.deductiblePaise));
  return { status: "HUMAN_REVIEW_PENDING", eligibleLossPaise: compensation.amountPaise, deductiblePaise: policy.deductiblePaise, remainingLimitPaise: policy.remainingLimitPaise, recommendationPaise: recommendation, reasons: ["Synthetic evidence meets these limited checks; recommendation is non-binding and subject to human review."], evidenceIds: [policy.id, reliance!.id, compensation.id], simulation: true, humanReviewRequired: true };
}
