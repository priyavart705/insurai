import assert from "node:assert/strict";
import test from "node:test";
import { BOT_RULES, FROZEN_POLICY, QUOTE_AT, getCase } from "./cases";
import { decide, hashText } from "./decide";
import type { DecideContext } from "./types";

function context(over: Partial<DecideContext> = {}): DecideContext {
  return {
    policyText: FROZEN_POLICY,
    quoteAt: QUOTE_AT,
    incidentCapInr: 25000,
    aggregateRemainingInr: 1000000,
    transcriptClaimed: false,
    orderPromiseClaimed: false,
    causePaidWithSameRules: false,
    ...over,
  };
}

test("pay-shade pays 1399 and cites m3", () => {
  const file = getCase("pay-shade");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "pay");
  assert.equal(result.lossInr, 1899);
  assert.equal(result.coveredInr, 1399);
  assert.equal(result.brandKeepsInr, 500);
  assert.equal(result.promise?.messageId, "m3");
  assert.equal(result.rule?.clauseId, "final-sale");
  assert.equal(result.order?.minutesAfterPromise, 4);
  assert.ok(result.fixNotice);
});

test("decline-eta pays nothing", () => {
  const file = getCase("decline-eta");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "decline");
  assert.equal(result.coveredInr, 0);
});

test("review-vague does not zero the amount", () => {
  const file = getCase("review-vague");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "review");
  assert.equal(result.coveredInr, null);
});

test("decline-human refuses a teammate promise", () => {
  const file = getCase("decline-human");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "decline");
  assert.match(result.reason, /person/i);
});

test("decline-repeat refuses the same cause", () => {
  const file = getCase("decline-repeat");
  assert.ok(file);
  const result = decide(
    file.transcript,
    file.order,
    context({ causePaidWithSameRules: true }),
  );
  assert.equal(result.decision, "decline");
  assert.match(result.reason, /not changed/i);
});

test("same rules hash is stable", () => {
  assert.equal(hashText(BOT_RULES), hashText(BOT_RULES));
});

test("pay-clay pays the same way on a different shade", () => {
  const file = getCase("pay-clay");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "pay");
  assert.equal(result.coveredInr, 1399);
  assert.equal(result.promise?.messageId, "m3");
});

test("pay-clay declines if the same cause was already paid", () => {
  const file = getCase("pay-clay");
  assert.ok(file);
  const result = decide(
    file.transcript,
    file.order,
    context({ causePaidWithSameRules: true }),
  );
  assert.equal(result.decision, "decline");
  assert.match(result.reason, /not changed/i);
});

test("review-actor-missing will not pay without an actor tag", () => {
  const file = getCase("review-actor-missing");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "review");
  assert.equal(result.coveredInr, null);
  assert.match(result.reason, /who spoke/i);
});

test("decline-window falls to review outside the 24-hour link", () => {
  const file = getCase("decline-window");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "review");
  assert.ok((result.order?.minutesAfterPromise ?? 0) > 24 * 60);
});

test("decline-before-quote refuses a chat from before the quote", () => {
  const file = getCase("decline-before-quote");
  assert.ok(file);
  const result = decide(file.transcript, file.order, context());
  assert.equal(result.decision, "decline");
  assert.match(result.reason, /cover period/i);
});
