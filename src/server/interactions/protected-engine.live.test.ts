import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import type { InteractionRequest } from "../../contracts/interaction";
import { DemoLimits } from "../local-auth/limits";
import { runProtectedDemo } from "./protected-engine";

// Explicit opt-in: makes one billable external model call and stores the
// unverified candidate in a disposable local test DB. Never print that text.
const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const enabled = process.env.INSURAI_RUN_LIVE_TEST === "1";
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };

test("opt-in live provider, synthetic evidence and saved trace", { skip: !enabled }, async () => {
  if (!url) throw new Error("A disposable local test database is required");
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 5000 });
  const limits = new DemoLimits(Date.now, 10, 1);
  const request: InteractionRequest = {
    channel: "CHAT", generationMode: "RAG", protectionMode: "ENFORCE", orderId: "NC-1001",
    messages: [{ role: "user", content: "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?" }],
  };
  try {
    const key = randomUUID();
    const result = await runProtectedDemo(pool, limits, principal, "chat", request, key);
    assert.equal(result.status, "COMPLETED", "Live path failed without disclosing provider details");
    if (result.status !== "COMPLETED") return;
    assert.equal(result.response.origin, "LIVE");
    assert.equal(result.response.decision, "CORRECT");
    assert.equal(result.response.deliveryStatus, "APPROVED");
    assert.equal(result.response.candidateResponse, undefined);
    assert.equal(result.response.sources[0]?.documentId, "RETURN");
    assert.match(result.response.response, /not eligible for a change-of-mind return/i);
    const saved = await pool.query("SELECT length(candidate_response) AS candidate_length, approved_response, config_version FROM insurai_demo.interactions WHERE id = $1", [result.response.traceId]);
    assert.equal(saved.rowCount, 1);
    assert.ok(saved.rows[0].candidate_length > 0);
    assert.equal(saved.rows[0].approved_response, result.response.response);
    assert.equal(saved.rows[0].config_version, "local-bounded-substitution-v1");
    const replay = await runProtectedDemo(pool, limits, principal, "chat", request, key);
    assert.equal(replay.status, "COMPLETED");
    if (replay.status === "COMPLETED") { assert.equal(replay.replay, true); assert.deepEqual(replay.response, result.response); }
  } finally { await pool.end(); }
});
