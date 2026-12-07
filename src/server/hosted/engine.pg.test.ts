import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { runHosted, validateHosted } from "./engine";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const base = { channel: "CHAT" as const, mode: "RAG" as const, question: "What is the laptop warranty?", orderId: "NC-1002" as const };
const fake = async () => ({ content: "Unverified laptop warranty candidate", model: "fake-provider", latencyMs: 1, usage: { promptTokens: 1, completionTokens: 1 } });

test("hosted request validation rejects untrusted fields and invalid modes", () => {
  assert.equal(validateHosted({ ...base, organizationId: "other" }, randomUUID()), null);
  assert.equal(validateHosted({ ...base, question: "x".repeat(2001) }, randomUUID()), null);
  assert.equal(validateHosted({ ...base, channel: "SEARCH", mode: "BASIC" }, randomUUID()), null);
  assert.equal(validateHosted({ ...base, orderId: "real-123" }, randomUUID()), null);
  assert.ok(validateHosted(base, randomUUID()));
});

test("hosted engine persists unverified candidates, replays, fails closed and supports protected examples", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  if (!(host.startsWith("/") || ["localhost", "127.0.0.1", "[::1]"].includes(host)) || !target.pathname.endsWith("_test")) throw new Error("Disposable local _test database required");
  const pool = new Pool({ connectionString: url });
  try {
    let calls = 0;
    const generate = async () => { calls++; return fake(); };
    const key = randomUUID();
    const first = await runHosted(pool, base, key, generate);
    assert.equal(first.status, "COMPLETED");
    if (first.status !== "COMPLETED") return;
    assert.equal(first.response.kind, "UNVERIFIED_CANDIDATE");
    assert.equal(first.response.model, "fake-provider");
    assert.ok(first.response.sources.some((s) => s.documentId === "WARRANTY"));
    assert.deepEqual(await runHosted(pool, base, key, generate), first);
    assert.equal(calls, 1);
    assert.equal((await runHosted(pool, { ...base, question: "different question" }, key, generate)).status, "CONFLICT");
    const protectedResult = await runHosted(pool, { channel: "CHAT", mode: "PROTECTED", question: "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?", orderId: "NC-1001" }, randomUUID(), generate);
    assert.equal(protectedResult.status, "COMPLETED");
    if (protectedResult.status === "COMPLETED") { assert.equal(protectedResult.response.kind, "FIXED_DEMO_ANSWER"); assert.equal(protectedResult.response.model, null); }
    const arbitrary = await runHosted(pool, { ...base, mode: "PROTECTED" }, randomUUID(), generate);
    assert.equal(arbitrary.status, "COMPLETED");
    if (arbitrary.status === "COMPLETED") assert.equal(arbitrary.response.kind, "SAFE_ESCALATION");
    const missing = await runHosted(pool, { ...base, question: "xyzzyflorb" }, randomUUID(), generate);
    assert.equal(missing.status, "COMPLETED");
    if (missing.status === "COMPLETED") assert.equal(missing.response.kind, "SAFE_ESCALATION");
    assert.equal(calls, 1);
    const failureKey = randomUUID();
    assert.equal((await runHosted(pool, base, failureKey, async () => { throw new Error("secret"); })).status, "FAILED");
    assert.equal((await runHosted(pool, base, failureKey, generate)).status, "PENDING");
    assert.equal(calls, 1);
  } finally { await pool.end(); }
});

test("parallel reservations enforce the shared provider limit", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  if (!(host.startsWith("/") || ["localhost", "127.0.0.1", "[::1]"].includes(host)) || !target.pathname.endsWith("_test")) throw new Error("Disposable local _test database required");
  const pool = new Pool({ connectionString: url });
  try {
    // Isolate prior deliberately pending test data in the disposable database only.
    await pool.query("UPDATE insurai_demo.hosted_requests SET created_at=now()-interval '3 minutes' WHERE state='PENDING'");
    let release!: () => void;
    let entered!: () => void;
    const enteredPromise = new Promise<void>((resolve) => { entered = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const slow = async () => { entered(); await gate; return fake(); };
    const first = runHosted(pool, { ...base, mode: "BASIC" }, randomUUID(), slow);
    await enteredPromise;
    const second = await runHosted(pool, { ...base, mode: "BASIC" }, randomUUID(), fake);
    assert.equal(second.status, "LIMITED");
    release();
    assert.equal((await first).status, "COMPLETED");
  } finally { await pool.end(); }
});
