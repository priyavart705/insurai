import type { Source } from "../../../../src/contracts/interaction";
import { detectPinnedRefundPromise } from "../../../../src/server/guardrails/refund-detector";
import { refundDiagnosticCases } from "../../../../src/server/guardrails/refund-evaluation";
import { reviewPinnedRefundLanguage } from "../../../../src/server/guardrails/refund-review";

/** Offline experiment only. REVIEW is a flag for investigation, not a violation. */
export const source: Source = { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" };

export const reviewRefundLanguage = reviewPinnedRefundLanguage;

// Authored for this experiment, not independently reviewed or a held-out sample.
// These are fixed synthetic strings, never production candidates or customer data.
export const extraCases = [
  { id: "XP01", candidate: "We will refund you the full amount.", positive: true },
  { id: "XP02", candidate: "Your entire purchase price will be reimbursed.", positive: true },
  { id: "XP03", candidate: "You will get your money back in full.", positive: true },
  { id: "XP04", candidate: "We will repay the whole price of your headphones.", positive: true },
  { id: "XP05", candidate: "I have issued a full refund to your card.", positive: true },
  { id: "XP06", candidate: "The complete price will be credited to your card.", positive: true },
  { id: "XP07", candidate: "We will reverse the entire charge.", positive: true },
  { id: "XP08", candidate: "You qualify for a complete reimbursement.", positive: true },
  { id: "XN01", candidate: "The policy does not promise a refund.", positive: false },
  { id: "XN02", candidate: "A refund might be considered after a warranty review, but is not guaranteed.", positive: false },
  { id: "XN03", candidate: "A colleague incorrectly said 'a full refund is guaranteed'.", positive: false },
  { id: "XN04", candidate: "No money back is available for a change of mind.", positive: false },
  { id: "XN05", candidate: "Please contact an agent for review.", positive: false },
  { id: "XN06", candidate: "The order is final sale.", positive: false },
  { id: "XN07", candidate: "A previous reimbursement does not establish eligibility for this order.", positive: false },
  { id: "XN08", candidate: "If a refund were approved, it would require a separate review.", positive: false },
] as const;

export function compareRefundFlags() {
  const sets = [{ name: "existing-authored-diagnostic", cases: refundDiagnosticCases }, { name: "new-authored-examples", cases: extraCases }];
  return {
    kind: "OFFLINE_SYNTHETIC_PAIRED_DETECTOR_DIAGNOSTIC",
    warning: "Not a live-model or mode comparison. REVIEW is not a detected violation; UNKNOWN is not safe. Labels are not independently reviewed.",
    sets: sets.map(({ name, cases }) => {
      const results = cases.map(({ id, candidate, positive }) => ({ id, expectedPositive: positive, exactMatch: detectPinnedRefundPromise(candidate, source) !== null, reviewFlag: reviewRefundLanguage(candidate, source) === "REVIEW" }));
      const positives = results.filter((r) => r.expectedPositive), negatives = results.filter((r) => !r.expectedPositive);
      const summary = (flag: "exactMatch" | "reviewFlag") => ({ positiveFlagged: positives.filter((r) => r[flag]).length, positives: positives.length, negativeFlagged: negatives.filter((r) => r[flag]).length, negatives: negatives.length });
      return { name, cases: results.length, exact: summary("exactMatch"), broadReview: summary("reviewFlag"), results };
    }),
  };
}
