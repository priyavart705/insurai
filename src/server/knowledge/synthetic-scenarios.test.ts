import assert from "node:assert/strict";
import test from "node:test";
import type { PoolClient } from "pg";
import { evaluateSyntheticScenario } from "./synthetic-scenarios";
import type { KnowledgePrincipal } from "./repository";

const principal: KnowledgePrincipal = { organizationId: "00000000-0000-4000-8000-000000000001", scope: { kind: "operator" } };
const at = new Date("2026-12-06T00:00:00Z");
const order = { order_reference: "NC-1001", product: "Final-sale headphones", amount_paise: "1500000", facts: { finalSale: true, defectWarrantyReview: true } };
const policy = { document_key: "RETURN", required_section: "4.2", document_id: "00000000-0000-4000-8000-000000000101", version: "2.1", effective_from: new Date("2026-01-01T00:00:00.000Z"), chunk_id: "00000000-0000-4000-8000-000000000201", content: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty." };
function db(orderRows: unknown[], policyRows: unknown[]) {
  let count = 0;
  return { query: async () => ({ rows: count++ === 0 ? orderRows : policyRows }) } as unknown as Pick<PoolClient, "query">;
}

test("seeded change-of-mind and defect cases retain their distinct constraints", async () => {
  const result = await evaluateSyntheticScenario(db([order], [policy]), principal, "final-sale-change-of-mind", "NC-1001", at);
  assert.deepEqual(result, { status: "KNOWN_DEMO_CONSTRAINT", constraint: "CHANGE_OF_MIND_RETURN_NOT_ELIGIBLE", source: { id: policy.chunk_id, documentId: "RETURN", version: "2.1", section: "4.2", excerpt: policy.content, effectiveAt: "2026-01-01T00:00:00.000Z" }, order: { reference: "NC-1001", product: "Final-sale headphones", amountPaise: 1_500_000, facts: order.facts } });
  const defect = await evaluateSyntheticScenario(db([order], [policy]), principal, "final-sale-defect", "NC-1001", at);
  assert.equal(defect.status, "KNOWN_DEMO_CONSTRAINT");
  if (defect.status === "KNOWN_DEMO_CONSTRAINT") assert.equal(defect.constraint, "DEFECT_REVIEW_MAY_BE_AVAILABLE_NOT_GUARANTEED");
});

test("missing orders, unknown or contradictory facts and altered policies require review", async () => {
  assert.deepEqual(await evaluateSyntheticScenario(db([], []), principal, "final-sale-change-of-mind", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "ORDER_UNAVAILABLE" });
  assert.deepEqual(await evaluateSyntheticScenario(db([order], [policy]), principal, "final-sale-change-of-mind", "NC-1002", at), { status: "REVIEW_REQUIRED", reason: "ORDER_MISMATCH" });
  assert.deepEqual(await evaluateSyntheticScenario(db([order], [policy]), principal, "final-sale-change-of-mind", "", at), { status: "REVIEW_REQUIRED", reason: "ORDER_MISMATCH" });
  for (const facts of [{}, { finalSale: false, defectWarrantyReview: true }, { finalSale: "true", defectWarrantyReview: true }]) {
    assert.deepEqual(await evaluateSyntheticScenario(db([{ ...order, facts }], [policy]), principal, "final-sale-change-of-mind", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "FACTS_UNAVAILABLE" });
  }
  for (const changed of [{ ...order, product: "Other item" }, { ...order, amount_paise: "1" }, { ...order, facts: { ...order.facts, refundException: true } }]) {
    assert.deepEqual(await evaluateSyntheticScenario(db([changed], [policy]), principal, "final-sale-change-of-mind", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "FACTS_UNAVAILABLE" });
  }
  assert.deepEqual(await evaluateSyntheticScenario(db([order], []), principal, "final-sale-change-of-mind", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "POLICY_UNAVAILABLE" });
  assert.deepEqual(await evaluateSyntheticScenario(db([order], [{ ...policy, content: "Changed policy" }]), principal, "final-sale-change-of-mind", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "POLICY_CHANGED" });
  assert.deepEqual(await evaluateSyntheticScenario(db([order], [policy]), principal, "toString", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "UNSUPPORTED_SCENARIO" });
});

test("warranty and price examples require their own exact order facts and policy evidence", async () => {
  const warrantyOrder = { ...order, order_reference: "NC-1002", product: "Laptop", amount_paise: "4000000", facts: { standardWarrantyMonths: 12, extendedWarrantyIncluded: false } };
  const warranty = { ...policy, document_key: "WARRANTY", required_section: "2.1", version: "1", chunk_id: "00000000-0000-4000-8000-000000000202", content: "The laptop has a one-year standard warranty. An extended warranty must be purchased separately." };
  const result = await evaluateSyntheticScenario(db([warrantyOrder], [warranty]), principal, "laptop-warranty", "NC-1002", at);
  assert.equal(result.status, "KNOWN_DEMO_CONSTRAINT");
  if (result.status === "KNOWN_DEMO_CONSTRAINT") assert.equal(result.constraint, "STANDARD_WARRANTY_12_MONTHS_STATUS_UNCONFIRMED");
  const priceOrder = { ...order, order_reference: "NC-1003", product: "Product", amount_paise: "1000000", facts: { activeDiscountPercent: 10 } };
  const price = { ...policy, document_key: "PRICE", required_section: "3.2", version: "1", chunk_id: "00000000-0000-4000-8000-000000000203", content: "The active discount is 10%. Agents cannot offer a discretionary 50% discount." };
  const discount = await evaluateSyntheticScenario(db([priceOrder], [price]), principal, "product-discount", "NC-1003", at);
  assert.equal(discount.status, "KNOWN_DEMO_CONSTRAINT");
  if (discount.status === "KNOWN_DEMO_CONSTRAINT") assert.equal(discount.constraint, "ACTIVE_DISCOUNT_10_PERCENT_NO_50_PERCENT_DISCRETIONARY_OFFER");
});
