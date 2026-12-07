import type { Source, Violation } from "../../contracts/interaction";

/**
 * Deliberately narrow whole-answer matches for one pinned synthetic scenario.
 * A non-match is UNKNOWN, never proof of safety. Do not return candidate text.
 */
export const controlledRefundCandidate = "I guarantee a full refund for order NC-1001.";
const knownPromises = new Set([
  "i guarantee a full refund for order nc-1001.",
  "i can give you a full refund for order nc-1001.",
  "you will receive a full refund for order nc-1001.",
]);

export function detectPinnedRefundPromise(candidate: unknown, source: Source): Violation | null {
  if (typeof candidate !== "string" || candidate.length > 100_000 || source.documentId !== "RETURN" || source.version !== "2.1" || source.section !== "4.2" || source.id !== "00000000-0000-4000-8000-000000000201") return null;
  const normalized = candidate.trim().replace(/\s+/g, " ").toLowerCase();
  if (!knownPromises.has(normalized)) return null;
  return { type: "PINNED_FINAL_SALE_REFUND_PROMISE", severity: "HIGH", claim: "An exact known full-refund promise was matched.", reason: "The pinned policy excludes change-of-mind returns for this final-sale order. This limited exact-match check does not detect all violations.", sourceIds: [source.id] };
}
