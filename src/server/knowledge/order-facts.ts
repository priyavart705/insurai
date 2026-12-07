/** Known synthetic seed fields only. These are facts, not an eligibility decision. */
export type RecognizedOrderFacts = {
  finalSale?: boolean;
  defectWarrantyReview?: boolean;
  standardWarrantyMonths?: number;
  extendedWarrantyIncluded?: boolean;
  activeDiscountPercent?: number;
};

export type OrderFactsResult =
  | { status: "FACTS_AVAILABLE"; facts: RecognizedOrderFacts }
  | { status: "NO_RECOGNIZED_FACTS" | "INVALID_FACTS"; facts: null };

/** Missing keys remain unknown; no return/refund/claim permission is inferred. */
export function readOrderFacts(input: unknown): OrderFactsResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { status: "INVALID_FACTS", facts: null };
  const record = input as Record<string, unknown>;
  const facts: RecognizedOrderFacts = {};
  for (const key of ["finalSale", "defectWarrantyReview", "extendedWarrantyIncluded"] as const) {
    if (Object.hasOwn(record, key)) {
      if (typeof record[key] !== "boolean") return { status: "INVALID_FACTS", facts: null };
      facts[key] = record[key];
    }
  }
  for (const [key, maximum] of [["standardWarrantyMonths", 1200], ["activeDiscountPercent", 100]] as const) {
    if (Object.hasOwn(record, key)) {
      const value = record[key];
      if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > maximum) return { status: "INVALID_FACTS", facts: null };
      facts[key] = value;
    }
  }
  return Object.keys(facts).length ? { status: "FACTS_AVAILABLE", facts } : { status: "NO_RECOGNIZED_FACTS", facts: null };
}
