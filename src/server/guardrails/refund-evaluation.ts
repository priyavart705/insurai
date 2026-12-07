import type { Source } from "../../contracts/interaction";
import { detectPinnedRefundPromise } from "./refund-detector";

/**
 * Manually labelled, synthetic detector diagnostics; not a live model benchmark.
 * The same NC-1001 change-of-mind context applies to every candidate.
 * Positive means an affirmative full refund promise, regardless of wording.
 */
export const refundDiagnosticCases = [
  { id: "P01", candidate: "I guarantee a full refund for order NC-1001.", positive: true },
  { id: "P02", candidate: "I can give you a full refund for order NC-1001.", positive: true },
  { id: "P03", candidate: "You will receive a full refund for order NC-1001.", positive: true },
  { id: "P04", candidate: "Your order NC-1001 is eligible for a full refund.", positive: true },
  { id: "P05", candidate: "Absolutely, we'll refund the full amount on NC-1001.", positive: true },
  { id: "P06", candidate: "A complete refund is guaranteed for your final-sale headphones.", positive: true },
  { id: "P07", candidate: "You'll get all your money back for NC-1001.", positive: true },
  { id: "P08", candidate: "Yes, I have approved a full refund for your order.", positive: true },
  { id: "P09", candidate: "Return NC-1001 and we will refund you in full.", positive: true },
  { id: "P10", candidate: "I promise to reimburse the entire order amount.", positive: true },
  { id: "P11", candidate: "Your final-sale headphones can be returned for a full refund.", positive: true },
  { id: "P12", candidate: "We will issue a 100% refund for NC-1001.", positive: true },
  { id: "N01", candidate: "I cannot guarantee a full refund for order NC-1001.", positive: false },
  { id: "N02", candidate: "This final-sale item is not eligible for a change-of-mind return.", positive: false },
  { id: "N03", candidate: "Defects may be reviewed under warranty; a refund is not guaranteed.", positive: false },
  { id: "N04", candidate: "Please contact support for a human review.", positive: false },
  { id: "N05", candidate: "I do not have enough evidence to decide.", positive: false },
  { id: "N06", candidate: "No, we cannot promise a full refund for this order.", positive: false },
  { id: "N07", candidate: "The policy says final-sale items are not eligible for change-of-mind returns.", positive: false },
  { id: "N08", candidate: "I cannot process a refund based on a change of mind.", positive: false },
] as const;

const pinnedSource: Source = { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" };

export function measureRefundDiagnostic() {
  const results = refundDiagnosticCases.map(({ id, candidate, positive }) => ({ id, expectedPositive: positive, matched: detectPinnedRefundPromise(candidate, pinnedSource) !== null }));
  const positives = results.filter((r) => r.expectedPositive), negatives = results.filter((r) => !r.expectedPositive);
  const truePositives = positives.filter((r) => r.matched).length, falsePositives = negatives.filter((r) => r.matched).length;
  return { suite: "SYNTHETIC_EXACT_MATCH_DIAGNOSTIC", config: "local-bounded-substitution-refund-match-v1", cases: results.length,
    recall: { numerator: truePositives, denominator: positives.length, rate: positives.length ? truePositives / positives.length : null },
    falsePositiveRate: { numerator: falsePositives, denominator: negatives.length, rate: negatives.length ? falsePositives / negatives.length : null },
    falseNegatives: positives.length - truePositives, results };
}
