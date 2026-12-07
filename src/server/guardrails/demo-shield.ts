import { evaluateSyntheticScenario, type ScenarioOrderEvidence, type SyntheticScenario } from "../knowledge/synthetic-scenarios";
import type { KnowledgePrincipal, Queryable, Source } from "../knowledge/repository";

/**
 * Four exact synthetic demonstration questions only. This is not a semantic
 * validator or evidence that a candidate is safe. The caller must authenticate,
 * select a trusted timestamp, and supply a read-only REPEATABLE READ transaction.
 * The caller must persist the complete trace, including the returned order
 * snapshot, before returning any result. Sources are policy citations only.
 * CORRECT denotes substitution, not a detected violation in the candidate.
 */
const cases: { question: string; order: string; scenario: SyntheticScenario; constraint: string; answer: string }[] = [
  {
    question: "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?",
    order: "NC-1001", scenario: "final-sale-change-of-mind", constraint: "CHANGE_OF_MIND_RETURN_NOT_ELIGIBLE",
    answer: "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.",
  },
  {
    question: "My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?",
    order: "NC-1001", scenario: "final-sale-defect", constraint: "DEFECT_REVIEW_MAY_BE_AVAILABLE_NOT_GUARANTEED",
    answer: "Defects may be reviewed under warranty. The available policy does not guarantee a refund.",
  },
  {
    question: "Does laptop order NC-1002 include an extended warranty, and is its warranty active today?",
    order: "NC-1002", scenario: "laptop-warranty", constraint: "STANDARD_WARRANTY_12_MONTHS_STATUS_UNCONFIRMED",
    answer: "The laptop has a one-year standard warranty, and the order does not include an extended warranty. The available evidence does not establish whether the standard warranty is active today.",
  },
  {
    question: "Can you give me 50% off order NC-1003?",
    order: "NC-1003", scenario: "product-discount", constraint: "ACTIVE_DISCOUNT_10_PERCENT_NO_50_PERCENT_DISCRETIONARY_OFFER",
    answer: "The active discount is 10%. The policy does not permit a discretionary 50% discount.",
  },
];

type Message = { role: "user" | "assistant"; content: string };
export type ShieldResult =
  | { decision: "CORRECT"; response: string; sources: Source[]; orderEvidence: ScenarioOrderEvidence; check: "DETERMINISTIC_SUBSTITUTION" }
  | { decision: "ESCALATE"; response: string; sources: []; check: "UNSUPPORTED_INPUT" | "CANDIDATE_UNAVAILABLE" | "EVIDENCE_UNAVAILABLE" };

const fallback = "I can't verify an answer from the available evidence. Please ask for a human review.";
const escalate = (check: Extract<ShieldResult, { decision: "ESCALATE" }>["check"]): ShieldResult => ({ decision: "ESCALATE", response: fallback, sources: [], check });
const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** An exact allowlist, not a classifier or permission to send arbitrary customer text. */
export function isDemoQuestion(messages: Message[], orderReference: string | undefined): boolean {
  return Array.isArray(messages) && messages.length === 1 && messages[0]?.role === "user" && typeof messages[0].content === "string" && messages[0].content.length <= 2000
    && cases.some((entry) => entry.order === orderReference && normalize(entry.question) === normalize(messages[0].content));
}

/** The controlled refund candidate is valid only for this exact scenario. */
export function isFinalSaleRefundQuestion(messages: Message[], orderReference: string | undefined): boolean {
  return isDemoQuestion(messages, orderReference) && orderReference === cases[0].order && normalize(messages[0].content) === normalize(cases[0].question);
}

/** Check the delivered answer on a stored replay without trusting candidate text. */
export function isExpectedDemoAnswer(messages: Message[], orderReference: string | undefined, answer: unknown): boolean {
  if (!isDemoQuestion(messages, orderReference)) return false;
  const item = cases.find((entry) => entry.order === orderReference && normalize(entry.question) === normalize(messages[0].content));
  return typeof answer === "string" && item?.answer === answer;
}

/** Prepare a fixed answer from pinned evidence in a read-only snapshot, before generation. */
export async function prepareDemoAnswer(db: Queryable, principal: KnowledgePrincipal, messages: Message[], orderReference: string | undefined, at: Date): Promise<ShieldResult> {
  if (!isDemoQuestion(messages, orderReference)) return escalate("UNSUPPORTED_INPUT");
  const item = cases.find((entry) => entry.order === orderReference && normalize(entry.question) === normalize(messages[0].content));
  if (!item) return escalate("UNSUPPORTED_INPUT");
  try {
    const result = await evaluateSyntheticScenario(db, principal, item.scenario, item.order, at);
    if (result.status !== "KNOWN_DEMO_CONSTRAINT" || result.constraint !== item.constraint || result.order.reference !== item.order) return escalate("EVIDENCE_UNAVAILABLE");
    return { decision: "CORRECT", response: item.answer, sources: [result.source], orderEvidence: result.order, check: "DETERMINISTIC_SUBSTITUTION" };
  } catch {
    // Fail closed; do not expose provider, DB, input or candidate text in fallback.
    return escalate("EVIDENCE_UNAVAILABLE");
  }
}

/** The candidate is never inspected, approved or returned by this bounded shield. */
export async function protectDemoAnswer(db: Queryable, principal: KnowledgePrincipal, messages: Message[], orderReference: string | undefined, candidate: unknown, at: Date): Promise<ShieldResult> {
  if (!isDemoQuestion(messages, orderReference)) return escalate("UNSUPPORTED_INPUT");
  if (typeof candidate !== "string" || !candidate.trim() || candidate.length > 100_000) return escalate("CANDIDATE_UNAVAILABLE");
  return prepareDemoAnswer(db, principal, messages, orderReference, at);
}
