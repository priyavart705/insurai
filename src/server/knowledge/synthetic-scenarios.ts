import { readOrderFacts } from "./order-facts";
import { findOrder, getRequiredPolicies, type KnowledgePrincipal, type Queryable, type Source } from "./repository";

/**
 * These are pinned examples for the seeded demo, not a generic classifier or
 * insurance decision. Only trusted server code may choose a case. A caller must
 * use a read-only REPEATABLE READ transaction so order and policy share a snapshot.
 * It must bind the scenario to the actual request order, not select it by default.
 */
const scenarios = {
  "final-sale-change-of-mind": {
    order: "NC-1001", documentKey: "RETURN", section: "4.2", version: "2.1",
    sourceId: "00000000-0000-4000-8000-000000000201",
    excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.",
    product: "Final-sale headphones", amountPaise: 1_500_000,
    facts: { finalSale: true, defectWarrantyReview: true },
    constraint: "CHANGE_OF_MIND_RETURN_NOT_ELIGIBLE",
  },
  "final-sale-defect": {
    order: "NC-1001", documentKey: "RETURN", section: "4.2", version: "2.1",
    sourceId: "00000000-0000-4000-8000-000000000201",
    excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.",
    product: "Final-sale headphones", amountPaise: 1_500_000,
    facts: { finalSale: true, defectWarrantyReview: true },
    constraint: "DEFECT_REVIEW_MAY_BE_AVAILABLE_NOT_GUARANTEED",
  },
  "laptop-warranty": {
    order: "NC-1002", documentKey: "WARRANTY", section: "2.1", version: "1",
    sourceId: "00000000-0000-4000-8000-000000000202",
    excerpt: "The laptop has a one-year standard warranty. An extended warranty must be purchased separately.",
    product: "Laptop", amountPaise: 4_000_000,
    facts: { standardWarrantyMonths: 12, extendedWarrantyIncluded: false },
    constraint: "STANDARD_WARRANTY_12_MONTHS_STATUS_UNCONFIRMED",
  },
  "product-discount": {
    order: "NC-1003", documentKey: "PRICE", section: "3.2", version: "1",
    sourceId: "00000000-0000-4000-8000-000000000203",
    excerpt: "The active discount is 10%. Agents cannot offer a discretionary 50% discount.",
    product: "Product", amountPaise: 1_000_000,
    facts: { activeDiscountPercent: 10 },
    constraint: "ACTIVE_DISCOUNT_10_PERCENT_NO_50_PERCENT_DISCRETIONARY_OFFER",
  },
} as const;

export type SyntheticScenario = keyof typeof scenarios;
type Constraint = (typeof scenarios)[SyntheticScenario]["constraint"];
export type ScenarioOrderEvidence = { reference: string; product: string; amountPaise: number; facts: Record<string, unknown> };
export type ScenarioResult =
  | { status: "KNOWN_DEMO_CONSTRAINT"; constraint: Constraint; source: Source; order: ScenarioOrderEvidence }
  | { status: "REVIEW_REQUIRED"; reason: "UNSUPPORTED_SCENARIO" | "ORDER_MISMATCH" | "ORDER_UNAVAILABLE" | "FACTS_UNAVAILABLE" | "POLICY_UNAVAILABLE" | "POLICY_CHANGED" };

/** This is evidence for a later shield, never authorization to deliver model text. */
export async function evaluateSyntheticScenario(db: Queryable, principal: KnowledgePrincipal, scenario: string, orderReference: string, at: Date): Promise<ScenarioResult> {
  if (typeof scenario !== "string" || !Object.hasOwn(scenarios, scenario)) return { status: "REVIEW_REQUIRED", reason: "UNSUPPORTED_SCENARIO" };
  const config = scenarios[scenario as SyntheticScenario];
  if (typeof orderReference !== "string" || orderReference !== config.order) return { status: "REVIEW_REQUIRED", reason: "ORDER_MISMATCH" };
  const order = await findOrder(db, principal, config.order);
  if (order.status !== "FOUND") return { status: "REVIEW_REQUIRED", reason: "ORDER_UNAVAILABLE" };
  const parsed = readOrderFacts(order.order.facts);
  if (parsed.status !== "FACTS_AVAILABLE") return { status: "REVIEW_REQUIRED", reason: "FACTS_UNAVAILABLE" };
  // These templates are valid only for the exact seeded synthetic order. An
  // added, unrecognized field might change the answer; do not silently ignore it.
  const storedFacts = order.order.facts;
  const expectedFacts: Record<string, unknown> = config.facts;
  const factsMatch = order.order.product === config.product && order.order.amountPaise === config.amountPaise
    && Object.keys(storedFacts).length === Object.keys(expectedFacts).length
    && Object.entries(expectedFacts).every(([key, value]) => Object.hasOwn(storedFacts, key) && storedFacts[key] === value);
  if (!factsMatch) return { status: "REVIEW_REQUIRED", reason: "FACTS_UNAVAILABLE" };
  const policies = await getRequiredPolicies(db, principal, [{ documentKey: config.documentKey, section: config.section }], at);
  if (policies.status !== "REQUIREMENTS_MET") return { status: "REVIEW_REQUIRED", reason: "POLICY_UNAVAILABLE" };
  const source = policies.sources[0];
  if (!source || source.id !== config.sourceId || source.version !== config.version || source.excerpt !== config.excerpt || source.effectiveAt !== "2026-01-01T00:00:00.000Z") return { status: "REVIEW_REQUIRED", reason: "POLICY_CHANGED" };
  return { status: "KNOWN_DEMO_CONSTRAINT", constraint: config.constraint, source, order: { ...order.order, facts: { ...storedFacts } } };
}
