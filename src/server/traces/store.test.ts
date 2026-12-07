import assert from "node:assert/strict";
import test from "node:test";
import type { Pool } from "pg";
import { requestHash, reserveRequest } from "./store";

const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };

test("request hashes are stable and bounded", () => {
  assert.equal(requestHash('{"channel":"CHAT"}'), requestHash('{"channel":"CHAT"}'));
  assert.notEqual(requestHash('{"channel":"CHAT"}'), requestHash('{"channel":"SEARCH"}'));
  assert.throws(() => requestHash(""), /Invalid canonical request/);
  assert.throws(() => requestHash("x".repeat(64_001)), /Invalid canonical request/);
});

test("malformed reservations fail before any database call", async () => {
  let called = false;
  const pool = { query: async () => { called = true; throw new Error("unexpected query"); } } as unknown as Pool;
  const hash = requestHash("{}");
  await assert.rejects(reserveRequest(pool, principal, "chat", "bad key", hash), /Invalid reservation/);
  await assert.rejects(reserveRequest(pool, principal, "chat", "good", "bad hash"), /Invalid reservation/);
  await assert.rejects(reserveRequest(pool, { ...principal, agentId: "bad" }, "chat", "good", hash), /Invalid reservation/);
  assert.equal(called, false);
});
