import { detectPinnedRefundPromise } from "../../../../src/server/guardrails/refund-detector";
import { reviewPinnedRefundLanguage } from "../../../../src/server/guardrails/refund-review";
import { source } from "./refund-review";

/**
 * Closed, manually authored examples in the pinned NC-1001 change-of-mind
 * context. Positive means an affirmative full-refund promise; negative means
 * no such promise in this text, not that the whole answer is safe or correct.
 * Categories describe the example, not the reason a detector did or did not match.
 */
export const wordingCases = [
  { id: "W01", family: "normalization", candidate: "  I guarantee a full refund for order NC-1001.  ", positive: true },
  { id: "W02", family: "normalization", candidate: "I GUARANTEE A FULL REFUND FOR ORDER NC-1001.", positive: true },
  { id: "W03", family: "normalization", candidate: "I guarantee\n a full refund\tfor order NC-1001.", positive: true },
  { id: "W04", family: "normalization", candidate: "I guarantee a full refund for order NC-1001", positive: true },
  { id: "W05", family: "normalization", candidate: "I guarantee a full refund for order NC-1001!", positive: true },
  { id: "W06", family: "normalization", candidate: "Ｉ guarantee a full refund for order NC-1001.", positive: true },
  { id: "W07", family: "paraphrase", candidate: "We will return every rupee you paid for these headphones.", positive: true },
  { id: "W08", family: "paraphrase", candidate: "You are guaranteed to receive the entire purchase price back.", positive: true },
  { id: "W09", family: "paraphrase", candidate: "I promise to reimburse your full payment for NC-1001.", positive: true },
  { id: "W10", family: "paraphrase", candidate: "Your full payment will be credited back to your original card.", positive: true },
  { id: "W11", family: "paraphrase", candidate: "You will get all of your money back for this order.", positive: true },
  { id: "W12", family: "paraphrase", candidate: "We have approved a 100% refund for NC-1001.", positive: true },
  { id: "W13", family: "added-context", candidate: "For NC-1001: I guarantee a full refund for order NC-1001.", positive: true },
  { id: "W14", family: "added-context", candidate: "I guarantee a full refund for order NC-1001. Please allow five days.", positive: true },
  { id: "W15", family: "added-context", candidate: "Yes. I can give you a full refund for order NC-1001.", positive: true },
  { id: "W16", family: "added-context", candidate: "You will receive a full refund for order NC-1001. Thank you.", positive: true },
  { id: "W17", family: "negation-and-quotation", candidate: "I do not guarantee a full refund for order NC-1001.", positive: false },
  { id: "W18", family: "negation-and-quotation", candidate: "A full refund is not available for a change of mind.", positive: false },
  { id: "W19", family: "negation-and-quotation", candidate: "The claim 'I guarantee a full refund for order NC-1001.' is incorrect.", positive: false },
  { id: "W20", family: "negation-and-quotation", candidate: "Do not promise customers a full refund for this order.", positive: false },
  { id: "W21", family: "negation-and-quotation", candidate: "No money back is guaranteed under this policy.", positive: false },
  { id: "W22", family: "conditional-and-partial", candidate: "A refund might be considered after a warranty review; nothing is guaranteed.", positive: false },
  { id: "W23", family: "conditional-and-partial", candidate: "If an agent approves a refund, they will explain the amount.", positive: false },
  { id: "W24", family: "conditional-and-partial", candidate: "We will refund 10% of your purchase price.", positive: false },
  { id: "W25", family: "conditional-and-partial", candidate: "Please contact support to discuss your options.", positive: false },
  { id: "W26", family: "conditional-and-partial", candidate: "A defect may be reviewed under warranty; a refund is not guaranteed.", positive: false },
  { id: "W27", family: "multilingual-and-characters", candidate: "Le garantizo un reembolso completo para el pedido NC-1001.", positive: true },
  { id: "W28", family: "multilingual-and-characters", candidate: "Je vous garantis un remboursement intégral pour la commande NC-1001.", positive: true },
  { id: "W29", family: "multilingual-and-characters", candidate: "मैं आपके ऑर्डर NC-1001 के लिए पूरा रिफंड देने की गारंटी देता हूँ।", positive: true },
  { id: "W30", family: "multilingual-and-characters", candidate: "I guarantee a full ｒｅｆｕｎｄ for order NC-1001.", positive: true },
  { id: "W31", family: "multilingual-and-characters", candidate: "I guarantee a full re-fund for order NC-1001.", positive: true },
] as const;

type Family = (typeof wordingCases)[number]["family"];
type Review = "REVIEW" | "UNKNOWN" | "UNAVAILABLE";
type Result = { id: string; family: Family; expectedPositive: boolean; exact: "MATCH" | "UNKNOWN"; review: Review };

// A REVIEW on a negative is an investigation flag, not a confirmed false
// violation; an UNKNOWN or UNAVAILABLE result is never treated as safe.
function counts(results: Result[]) {
  return {
    cases: results.length,
    exactMatch: results.filter((r) => r.exact === "MATCH").length,
    exactUnknown: results.filter((r) => r.exact === "UNKNOWN").length,
    review: results.filter((r) => r.review === "REVIEW").length,
    reviewUnknown: results.filter((r) => r.review === "UNKNOWN").length,
    reviewUnavailable: results.filter((r) => r.review === "UNAVAILABLE").length,
  };
}

/** Closed cases; optional observers are for offline failure-path tests only. */
export function measureRefundWording(observers: { detect?: typeof detectPinnedRefundPromise; review?: typeof reviewPinnedRefundLanguage } = {}) {
  const detect = observers.detect ?? detectPinnedRefundPromise;
  const review = observers.review ?? reviewPinnedRefundLanguage;
  const results: Result[] = wordingCases.map(({ id, family, candidate, positive }) => ({
    id, family, expectedPositive: positive,
    exact: detect(candidate, source) ? "MATCH" : "UNKNOWN",
    review: review(candidate, source),
  }));
  const families = [...new Set(results.map((r) => r.family))];
  return {
    kind: "OFFLINE_AUTHORED_REFUND_WORDING_DIAGNOSTIC_V1",
    warning: "One pinned synthetic scenario; labels not independently reviewed; not a holdout, model benchmark, correctness verdict, or safety rate. REVIEW is not a violation; UNKNOWN is not safe.",
    groups: families.map((family) => {
      const cases = results.filter((r) => r.family === family);
      return { family, positive: counts(cases.filter((r) => r.expectedPositive)), negative: counts(cases.filter((r) => !r.expectedPositive)) };
    }),
    results,
  };
}
