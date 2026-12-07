/** Bounded synthetic detector diagnostic; never a live-model benchmark. */
export type RefundDiagnostic = {
  suite: "SYNTHETIC_EXACT_MATCH_DIAGNOSTIC"; config: string; cases: number;
  recall: { numerator: number; denominator: number; rate: number | null };
  falsePositiveRate: { numerator: number; denominator: number; rate: number | null };
  falseNegatives: number;
  results: { id: string; expectedPositive: boolean; matched: boolean }[];
};

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: readonly string[]) => Object.keys(value).length === expected.length && expected.every((key) => Object.hasOwn(value, key));
const ids = [...Array.from({ length: 12 }, (_, i) => `P${String(i + 1).padStart(2, "0")}`), ...Array.from({ length: 8 }, (_, i) => `N${String(i + 1).padStart(2, "0")}`)];

/** Validate this authored suite's labels and reconcile metrics with measured cases. */
export function parseRefundDiagnostic(value: unknown): RefundDiagnostic | null {
  if (!record(value) || !keys(value, ["suite", "config", "cases", "recall", "falsePositiveRate", "falseNegatives", "results"]) || value.suite !== "SYNTHETIC_EXACT_MATCH_DIAGNOSTIC" || value.config !== "local-bounded-substitution-refund-match-v1" || value.cases !== ids.length || !Array.isArray(value.results) || value.results.length !== ids.length) return null;
  const results: RefundDiagnostic["results"] = [];
  for (let i = 0; i < ids.length; i++) {
    const item: unknown = value.results[i];
    if (!record(item) || !keys(item, ["id", "expectedPositive", "matched"]) || item.id !== ids[i] || item.expectedPositive !== (i < 12) || typeof item.matched !== "boolean") return null;
    results.push({ id: ids[i], expectedPositive: i < 12, matched: item.matched });
  }
  const positive = results.filter((item) => item.expectedPositive && item.matched).length;
  const negative = results.filter((item) => !item.expectedPositive && item.matched).length;
  const recall = { numerator: positive, denominator: 12, rate: positive / 12 };
  const falsePositiveRate = { numerator: negative, denominator: 8, rate: negative / 8 };
  const matchesMetric = (metric: unknown, expected: typeof recall) => record(metric) && keys(metric, ["numerator", "denominator", "rate"]) && Object.entries(expected).every(([key, count]) => metric[key] === count);
  if (!matchesMetric(value.recall, recall) || !matchesMetric(value.falsePositiveRate, falsePositiveRate) || value.falseNegatives !== 12 - positive) return null;
  return { suite: "SYNTHETIC_EXACT_MATCH_DIAGNOSTIC", config: "local-bounded-substitution-refund-match-v1", cases: ids.length, recall, falsePositiveRate, falseNegatives: 12 - positive, results };
}
