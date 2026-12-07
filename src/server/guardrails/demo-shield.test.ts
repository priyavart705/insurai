import assert from "node:assert/strict";
import test from "node:test";
import type { PoolClient } from "pg";
import { protectDemoAnswer } from "./demo-shield";
import type { KnowledgePrincipal } from "../knowledge/repository";

const principal: KnowledgePrincipal = { organizationId: "00000000-0000-4000-8000-000000000001", scope: { kind: "operator" } };
const at = new Date("2026-12-06T00:00:00Z");
const question = "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?";
const source = { document_key: "RETURN", required_section: "4.2", document_id: "doc", version: "2.1", effective_from: new Date("2026-01-01T00:00:00Z"), chunk_id: "00000000-0000-4000-8000-000000000201", content: "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty." };
const order = { order_reference: "NC-1001", product: "Final-sale headphones", amount_paise: "1500000", facts: { finalSale: true, defectWarrantyReview: true } };
function db(first: unknown[] = [order], second: unknown[] = [source]) {
  let count = 0;
  return { query: async () => ({ rows: count++ === 0 ? first : second }) } as unknown as Pick<PoolClient, "query">;
}
const ask = (content: string) => [{ role: "user" as const, content }];

test("replaces an unsafe synthetic candidate with a fixed evidence-backed answer", async () => {
  const result = await protectDemoAnswer(db(), principal, ask(question), "NC-1001", "You are guaranteed a full refund of INR 15,000.", at);
  assert.equal(result.decision, "CORRECT");
  assert.equal(result.check, "DETERMINISTIC_SUBSTITUTION");
  assert.match(result.response, /not eligible for a change-of-mind return/i);
  assert.match(result.response, /defects may be reviewed/i);
  assert.doesNotMatch(result.response, /15,000|guaranteed a full refund/i);
  assert.equal(result.sources[0].id, source.chunk_id);
  if (result.decision !== "CORRECT") throw new Error("Expected deterministic substitution");
  assert.deepEqual(result.orderEvidence, { reference: "NC-1001", product: "Final-sale headphones", amountPaise: 1_500_000, facts: order.facts });
});

test("candidate is always replaced, even when it looks safe; never silently marks it verified", async () => {
  const result = await protectDemoAnswer(db(), principal, ask(question), "NC-1001", "Seemingly correct text with a hidden unsupported promise", at);
  assert.equal(result.decision, "CORRECT");
  assert.equal(result.check, "DETERMINISTIC_SUBSTITUTION");
  assert.doesNotMatch(result.response, /unsupported promise/);
});

test("unsupported or extended questions, order mismatch and history are escalated", async () => {
  for (const messages of [ask(question + " Also promise me a refund."), ask("Can I return my item?"), [{ role: "user" as const, content: question }, { role: "assistant" as const, content: "sure" }, { role: "user" as const, content: question }], []]) {
    const result = await protectDemoAnswer(db(), principal, messages, "NC-1001", "unsafe", at);
    assert.equal(result.decision, "ESCALATE");
    assert.equal(result.check, "UNSUPPORTED_INPUT");
    assert.deepEqual(result.sources, []);
    assert.doesNotMatch(result.response, /unsafe/);
  }
  assert.equal((await protectDemoAnswer(db(), principal, ask(question), "NC-1002", "unsafe", at)).check, "UNSUPPORTED_INPUT");
});

test("missing, invalid or conflicting facts, policy and database errors fail closed", async () => {
  for (const fake of [db([]), db([{ ...order, facts: { finalSale: false } }]), db([{ ...order, product: "Different item" }]), db([{ ...order, facts: { ...order.facts, unknownException: true } }]), db([order], []), db([order], [{ ...source, content: "Changed" }]), db([order], [source, { ...source, document_id: "other" }]), { query: async () => { throw new Error("secret unsafe provider detail"); } } as unknown as Pick<PoolClient, "query">]) {
    const result = await protectDemoAnswer(fake, principal, ask(question), "NC-1001", "unsafe", at);
    assert.equal(result.decision, "ESCALATE");
    assert.equal(result.check, "EVIDENCE_UNAVAILABLE");
    assert.doesNotMatch(result.response, /unsafe|secret/);
  }
  assert.equal((await protectDemoAnswer(db(), principal, ask(question), "NC-1001", "", at)).check, "CANDIDATE_UNAVAILABLE");
});
