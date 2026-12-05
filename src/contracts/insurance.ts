import type { IsoDateTime, Paise, UUID } from "./interaction";

/** Simulated recommendations only; never a real payment or binding policy. */
export type ClaimStatus = "PENDING_EVIDENCE" | "INELIGIBLE" | "HUMAN_REVIEW_PENDING";
export interface CreateClaimRequest { incidentId: UUID }
export interface ClaimResponse {
  id: UUID;
  incidentId: UUID;
  status: ClaimStatus;
  createdAt: IsoDateTime;
  eligibleLossPaise: Paise | null;
  deductiblePaise: Paise | null;
  remainingLimitPaise: Paise | null;
  recommendationPaise: Paise | null;
  reasons: string[];
  evidenceIds: UUID[];
  simulation: true;
  humanReviewRequired: true;
}
