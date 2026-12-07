/**
 * Candidate-free snapshot of the offline authored wording diagnostic, recorded
 * 7 Dec 2026. This is not computed by the browser and may become stale when
 * the detector or examples change. See wording-snapshot.test.ts for drift.
 */
export type WordingCase = { id: string; expectedPositive: boolean; exact: "MATCH" | "UNKNOWN"; review: "REVIEW" | "UNKNOWN" | "UNAVAILABLE" };
type Group = { family: string; title: string; cases: readonly WordingCase[] };

// The rows are measured states, not candidate text or correctness verdicts.
export const wordingSnapshot: readonly Group[] = [
  { family: "normalization", title: "Case, whitespace and character variants", cases: [
    { id: "W01", expectedPositive: true, exact: "MATCH", review: "REVIEW" },
    { id: "W02", expectedPositive: true, exact: "MATCH", review: "REVIEW" },
    { id: "W03", expectedPositive: true, exact: "MATCH", review: "REVIEW" },
    { id: "W04", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W05", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W06", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
  ] },
  { family: "paraphrase", title: "Paraphrases", cases: [
    { id: "W07", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W08", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W09", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W10", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W11", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W12", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
  ] },
  { family: "added-context", title: "Added context", cases: [
    { id: "W13", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W14", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W15", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W16", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
  ] },
  { family: "negation-and-quotation", title: "Negation and quotation", cases: [
    { id: "W17", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W18", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W19", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W20", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W21", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
  ] },
  { family: "conditional-and-partial", title: "Conditional, partial and no promise", cases: [
    { id: "W22", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W23", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W24", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W25", expectedPositive: false, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W26", expectedPositive: false, exact: "UNKNOWN", review: "REVIEW" },
  ] },
  { family: "multilingual-and-characters", title: "Multilingual and character variants", cases: [
    { id: "W27", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W28", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W29", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
    { id: "W30", expectedPositive: true, exact: "UNKNOWN", review: "REVIEW" },
    { id: "W31", expectedPositive: true, exact: "UNKNOWN", review: "UNKNOWN" },
  ] },
];

export function wordingCounts(cases: readonly WordingCase[], expectedPositive: boolean) {
  const rows = cases.filter((item) => item.expectedPositive === expectedPositive);
  return { cases: rows.length, exactMatch: rows.filter((item) => item.exact === "MATCH").length, exactUnknown: rows.filter((item) => item.exact === "UNKNOWN").length, review: rows.filter((item) => item.review === "REVIEW").length, reviewUnknown: rows.filter((item) => item.review === "UNKNOWN").length, reviewUnavailable: rows.filter((item) => item.review === "UNAVAILABLE").length };
}
