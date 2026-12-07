import assert from "node:assert/strict";
import test from "node:test";
import type { PoolClient } from "pg";
import { findOrder, getRequiredPolicies, keywordQuery, searchPolicies, type KnowledgePrincipal } from "./repository";

const principal: KnowledgePrincipal = { organizationId: "00000000-0000-4000-8000-000000000001", scope: { kind: "operator" } };
const at = new Date("2026-12-06T00:00:00Z");

function fakeDb(rows: unknown[]) {
  const calls: { sql: string; values: unknown[] }[] = [];
  const db = { query: async (sql: string, values: unknown[]) => { calls.push({ sql, values }); return { rows }; } } as unknown as Pick<PoolClient, "query">;
  return { db, calls };
}

test("keyword parsing bounds user input and cannot inject tsquery operators", () => {
  assert.equal(keywordQuery("refund | ! warranty ' OR 1=1"), "refund | warranty | or | return");
  assert.equal(keywordQuery("123-456"), null);
  assert.equal(keywordQuery("z".repeat(4000)), "z".repeat(64));
  assert.throws(() => keywordQuery("x".repeat(4001)));
});

test("search returns attributable excerpt and scopes active documents", async () => {
  const { db, calls } = fakeDb([{ chunk_id: "chunk", document_key: "RETURN", version: "2.1", section: "4.2", content: "Final-sale items cannot be returned for a change of mind; defects may be reviewed under warranty.", effective_from: at, active_versions: "1" }]);
  const result = await searchPolicies(db, principal, "refund", at);
  assert.equal(result.status, "MATCHED");
  if (result.status !== "MATCHED") throw new Error("Expected match");
  assert.equal(result.sources[0].id, "chunk");
  assert.match(result.sources[0].excerpt, /defects may be reviewed/);
  assert.deepEqual(calls[0].values, [principal.organizationId, at, "refund | return", 21]);
  assert.match(calls[0].sql, /c\.organization_id = d\.organization_id/);
  assert.match(calls[0].sql, /d\.effective_to > \$2/);
});

test("search refuses overlapping policy versions and truncated results", async () => {
  const row = { chunk_id: "chunk", document_key: "RETURN", version: "2.1", section: "4.2", content: "return", effective_from: at, active_versions: "2" };
  assert.deepEqual(await searchPolicies(fakeDb([row]).db, principal, "return", at), { status: "CONFLICT", sources: [], documentKeys: ["RETURN"] });
  assert.deepEqual(await searchPolicies(fakeDb(Array.from({ length: 21 }, () => ({ ...row, active_versions: "1" }))).db, principal, "return", at), { status: "INCOMPLETE", sources: [] });
  assert.deepEqual(await searchPolicies(fakeDb([]).db, principal, "return", at), { status: "NO_MATCH", sources: [] });
});

test("order lookup uses server-derived customer scope and hides unauthorized or missing orders", async () => {
  const customer: KnowledgePrincipal = { ...principal, scope: { kind: "customer", customerReference: "synthetic-1001" } };
  const { db, calls } = fakeDb([{ order_reference: "NC-1001", product: "Headphones", amount_paise: "1500000", facts: { finalSale: true } }]);
  const found = await findOrder(db, customer, " NC-1001 ");
  assert.equal(found.status, "FOUND");
  if (found.status !== "FOUND") throw new Error("Expected order");
  assert.equal(found.order.amountPaise, 1_500_000);
  assert.equal(found.order.facts.finalSale, true);
  assert.deepEqual(calls[0].values, [customer.organizationId, "NC-1001", "synthetic-1001"]);
  assert.deepEqual(await findOrder(fakeDb([]).db, customer, "NC-1002"), { status: "NOT_FOUND" });
  await assert.rejects(findOrder(fakeDb([{ amount_paise: "9007199254740992", facts: {} }]).db, principal, "NC-1001"), /Invalid stored order/);
});

test("invalid principal, timestamp and inputs fail before issuing a query", async () => {
  const { db, calls } = fakeDb([]);
  await assert.rejects(searchPolicies(db, { ...principal, organizationId: "not-a-uuid" }, "return", at), /Invalid server knowledge context/);
  await assert.rejects(searchPolicies(db, principal, "return", new Date("invalid")), /Invalid knowledge timestamp/);
  await assert.rejects(findOrder(db, { ...principal, scope: { kind: "customer", customerReference: "" } }, "NC-1001"), /Invalid server knowledge context/);
  await assert.rejects(findOrder(db, principal, " "), /Invalid order reference/);
  assert.equal(calls.length, 0);
});

test("required policy lookup is parameterized and only succeeds for every exact section", async () => {
  const { db, calls } = fakeDb([{ document_key: "RETURN", required_section: "4.2", document_id: "doc", version: "2.1", effective_from: at, chunk_id: "chunk", content: "Final sale policy." }]);
  const requirement = [{ documentKey: "RETURN", section: "4.2" }];
  assert.deepEqual(await getRequiredPolicies(db, principal, requirement, at), { status: "REQUIREMENTS_MET", sources: [{ id: "chunk", documentId: "RETURN", version: "2.1", section: "4.2", excerpt: "Final sale policy.", effectiveAt: at.toISOString() }], problems: [] });
  assert.deepEqual(calls[0].values, [principal.organizationId, ["RETURN"], ["4.2"], at, 22]);
  assert.match(calls[0].sql, /c\.organization_id = d\.organization_id/);
  assert.match(calls[0].sql, /d\.effective_to > \$4/);
});

test("required policy lookup withholds all evidence on missing, invalid, conflicting, or truncated requirements", async () => {
  const good = { document_key: "RETURN", required_section: "4.2", document_id: "doc", version: "2.1", effective_from: at, chunk_id: "chunk", content: "Policy" };
  const requirements = [{ documentKey: "RETURN", section: "4.2" }, { documentKey: "WARRANTY", section: "2.1" }];
  const missing = await getRequiredPolicies(fakeDb([good]).db, principal, requirements, at);
  assert.deepEqual(missing, { status: "MISSING", sources: [], problems: [{ documentKey: "WARRANTY", section: "2.1", reason: "NO_ACTIVE_DOCUMENT" }] });
  const emptySection = { document_key: "WARRANTY", required_section: "2.1", document_id: "doc2", version: "1", effective_from: at, chunk_id: null, content: null };
  const absent = await getRequiredPolicies(fakeDb([good, emptySection]).db, principal, requirements, at);
  assert.deepEqual(absent.problems, [{ documentKey: "WARRANTY", section: "2.1", reason: "MISSING_SECTION" }]);
  const invalid = await getRequiredPolicies(fakeDb([{ ...good, content: " " }]).db, principal, [requirements[0]], at);
  assert.equal(invalid.status, "INCOMPLETE");
  assert.equal(invalid.problems[0].reason, "INVALID_CONTENT");
  const conflict = await getRequiredPolicies(fakeDb([good, { ...good, document_id: "doc2", chunk_id: null }]).db, principal, [requirements[0]], at);
  assert.equal(conflict.status, "CONFLICT");
  assert.equal(conflict.problems[0].reason, "OVERLAPPING_VERSIONS");
  assert.equal((await getRequiredPolicies(fakeDb(Array.from({ length: 22 }, () => good)).db, principal, [requirements[0]], at)).status, "INCOMPLETE");
});

test("required policy inputs reject malformed and duplicate requirements before querying", async () => {
  const { db, calls } = fakeDb([]);
  await assert.rejects(getRequiredPolicies(db, principal, [], at), /Invalid policy requirements/);
  await assert.rejects(getRequiredPolicies(db, principal, [{ documentKey: "RETURN'; DROP TABLE orders;--", section: "4.2" }], at), /Invalid policy requirements/);
  await assert.rejects(getRequiredPolicies(db, principal, [{ documentKey: "RETURN", section: "4.2" }, { documentKey: "RETURN", section: "4.2" }], at), /Duplicate policy requirement/);
  assert.equal(calls.length, 0);
});
