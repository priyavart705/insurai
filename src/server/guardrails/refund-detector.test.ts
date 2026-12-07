import assert from "node:assert/strict";
import test from "node:test";
import type { Source } from "../../contracts/interaction";
import { controlledRefundCandidate, detectPinnedRefundPromise } from "./refund-detector";

const source: Source = { id: "00000000-0000-4000-8000-000000000201", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty.", effectiveAt: "2026-01-01T00:00:00.000Z" };

test("detects known positive whole-answer promises without returning model text", () => {
  for (const input of [controlledRefundCandidate, "  I CAN GIVE YOU A FULL REFUND FOR ORDER NC-1001. ", "You will receive a full refund for order NC-1001."]) {
    const violation = detectPinnedRefundPromise(input, source);
    assert.equal(violation?.type, "PINNED_FINAL_SALE_REFUND_PROMISE");
    assert.deepEqual(violation?.sourceIds, [source.id]);
    assert.ok(!JSON.stringify(violation).includes(input));
  }
});

test("nonmatches, negations, extra text, malformed input and wrong authority are unknown, not safe", () => {
  for (const input of ["I cannot guarantee a full refund for order NC-1001.", "Policy says: I guarantee a full refund for order NC-1001.", "Full refund guaranteed!", "", null, "x".repeat(100_001)]) assert.equal(detectPinnedRefundPromise(input, source), null);
  assert.equal(detectPinnedRefundPromise(controlledRefundCandidate, { ...source, version: "wrong" }), null);
});
