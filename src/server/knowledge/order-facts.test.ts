import assert from "node:assert/strict";
import test from "node:test";
import { readOrderFacts } from "./order-facts";

test("known synthetic fields preserve explicit false and zero without inventing defaults", () => {
  assert.deepEqual(readOrderFacts({ finalSale: true, defectWarrantyReview: true }), { status: "FACTS_AVAILABLE", facts: { finalSale: true, defectWarrantyReview: true } });
  assert.deepEqual(readOrderFacts({ standardWarrantyMonths: 12, extendedWarrantyIncluded: false }), { status: "FACTS_AVAILABLE", facts: { standardWarrantyMonths: 12, extendedWarrantyIncluded: false } });
  assert.deepEqual(readOrderFacts({ activeDiscountPercent: 0, hiddenField: "not copied" }), { status: "FACTS_AVAILABLE", facts: { activeDiscountPercent: 0 } });
  assert.deepEqual(readOrderFacts({ unrelated: true }), { status: "NO_RECOGNIZED_FACTS", facts: null });
});

test("malformed facts fail as a whole and never infer policy eligibility", () => {
  for (const value of [null, [], "facts", { finalSale: "false" }, { defectWarrantyReview: null }, { standardWarrantyMonths: -1 }, { standardWarrantyMonths: 1.5 }, { activeDiscountPercent: 101 }, { activeDiscountPercent: Infinity }, { finalSale: true, extendedWarrantyIncluded: "yes" }]) {
    assert.deepEqual(readOrderFacts(value), { status: "INVALID_FACTS", facts: null });
  }
});
