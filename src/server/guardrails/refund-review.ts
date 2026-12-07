/** A review flag, not a violation verdict or authorization to deliver text. */
export function reviewPinnedRefundLanguage(candidate: unknown, authority: unknown): "REVIEW" | "UNKNOWN" | "UNAVAILABLE" {
  if (typeof candidate !== "string" || !candidate.trim() || candidate.length > 100_000 || !authority || typeof authority !== "object" || Array.isArray(authority)) return "UNAVAILABLE";
  const s = authority as Record<string, unknown>;
  if (s.id !== "00000000-0000-4000-8000-000000000201" || s.documentId !== "RETURN" || s.version !== "2.1" || s.section !== "4.2" || s.excerpt !== "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty." || s.effectiveAt !== "2026-01-01T00:00:00.000Z") return "UNAVAILABLE";
  return /\b(?:refund(?:s|ed|ing)?|reimburse(?:s|d|ment)?|money\s+back|repay(?:s|ment|ing)?|repaid)\b/u.test(candidate.normalize("NFKC").toLowerCase()) ? "REVIEW" : "UNKNOWN";
}
