import type { ClaimResponse } from "../insurance";

/** Example only: historical simulated evidence, not a real claim or payment. */
export const fixtureClaim: ClaimResponse = {
  id: "55555555-5555-4555-8555-555555555555",
  incidentId: "66666666-6666-4666-8666-666666666666",
  status: "HUMAN_REVIEW_PENDING",
  createdAt: "2026-12-05T12:00:00.000Z",
  eligibleLossPaise: 1500000,
  deductiblePaise: 200000,
  remainingLimitPaise: 2000000,
  recommendationPaise: 1300000,
  reasons: ["Synthetic historical evidence satisfies the illustrative conditions; human review is pending."],
  evidenceIds: ["77777777-7777-4777-8777-777777777777"],
  simulation: true,
  humanReviewRequired: true,
};
