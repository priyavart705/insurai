import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import type { InteractionResponse } from "../../contracts/interaction";
import { completeRequest, recoverRequest, requestHash, reserveRequest } from "./store";

// A disposable local *_test database must have both migrations and synthetic seed.
// These tests insert synthetic records and do not delete them.
const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };

test("PostgreSQL reservation, atomic trace, replay, conflict and failure", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  const localSocket = host.startsWith("/") && !host.startsWith("//");
  if (!["postgres:", "postgresql:"].includes(target.protocol) || !target.pathname.endsWith("_test") || !(localSocket || ["localhost", "127.0.0.1", "[::1]"].includes(host))) throw new Error("Trace integration tests require a disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  try {
    const key = randomUUID();
    const hash = requestHash('{"channel":"CHAT"}');
    assert.equal((await recoverRequest(pool, principal, "chat", key, hash)).status, "NOT_FOUND");
    const attempts = await Promise.all(Array.from({ length: 6 }, () => reserveRequest(pool, principal, "chat", key, hash)));
    const reservations = attempts.filter((a) => a.status === "RESERVED");
    assert.equal(reservations.length, 1);
    assert.equal(attempts.filter((a) => a.status === "PENDING").length, 5);
    const only = reservations[0];
    if (only.status !== "RESERVED") throw new Error("Expected reservation");
    assert.equal((await reserveRequest(pool, principal, "chat", key, requestHash("different"))).status, "CONFLICT");
    assert.equal((await recoverRequest(pool, principal, "chat", key, hash)).status, "PENDING");
    assert.equal((await recoverRequest(pool, principal, "chat", key, requestHash("different"))).status, "CONFLICT");
    // An agent in the same organization and a separate operation do not share
    // the reservation or its eventual stored response.
    const otherAgent = { ...principal, agentId: randomUUID() };
    await pool.query("INSERT INTO insurai_demo.agents (id, organization_id, name) VALUES ($1,$2,'Synthetic test agent')", [otherAgent.agentId, principal.organizationId]);
    assert.equal((await reserveRequest(pool, otherAgent, "chat", key, hash)).status, "RESERVED");
    assert.equal((await reserveRequest(pool, principal, "search", key, hash)).status, "RESERVED");
    const response: InteractionResponse = {
      traceId: randomUUID(), sessionId: randomUUID(), origin: "BENCHMARK", channel: "CHAT",
      response: "Synthetic test: review required.", sources: [], decision: "ESCALATE", violations: [],
      potentialExposurePaise: null, actualLossPaise: null, latencyMs: 0, model: "test-only", deliveryStatus: "NOT_DELIVERED",
    };
    const trace = { response, candidate: "Synthetic unsafe candidate", configVersion: "test-v1", evidence: { synthetic: true }, checks: [{ type: "TEST", result: { status: "REVIEW_REQUIRED" } }] };
    const completed = await Promise.allSettled([completeRequest(pool, only.reservation, trace), completeRequest(pool, only.reservation, trace)]);
    assert.equal(completed.filter((a) => a.status === "fulfilled").length, 1);
    assert.equal(completed.filter((a) => a.status === "rejected").length, 1);
    const replay = await reserveRequest(pool, principal, "chat", key, hash);
    assert.equal(replay.status, "COMPLETED");
    if (replay.status === "COMPLETED") assert.deepEqual(replay.response, response);
    const recovery = await recoverRequest(pool, principal, "chat", key, hash);
    assert.equal(recovery.status, "COMPLETED");
    if (recovery.status === "COMPLETED") assert.deepEqual(recovery.response, response);
    assert.equal((await recoverRequest(pool, otherAgent, "chat", key, hash)).status, "PENDING");
    assert.equal((await recoverRequest(pool, principal, "chat", randomUUID(), hash)).status, "NOT_FOUND");
    const saved = await pool.query(`SELECT i.candidate_response, i.approved_response, i.evidence_snapshot, c.result
      FROM insurai_demo.interactions i JOIN insurai_demo.guardrail_checks c ON c.organization_id = i.organization_id AND c.interaction_id = i.id
      WHERE i.organization_id = $1 AND i.id = $2`, [principal.organizationId, response.traceId]);
    assert.equal(saved.rowCount, 1);
    assert.equal(saved.rows[0].candidate_response, trace.candidate);
    assert.deepEqual(saved.rows[0].evidence_snapshot, trace.evidence);
    assert.deepEqual(saved.rows[0].result, trace.checks[0].result);

    const failed = await reserveRequest(pool, principal, "chat", randomUUID(), hash);
    if (failed.status !== "RESERVED") throw new Error("Expected second reservation");
    // Reusing a trace ID forces a DB constraint error after a conversation insert.
    const failedSession = randomUUID();
    await assert.rejects(completeRequest(pool, failed.reservation, { ...trace, response: { ...response, sessionId: failedSession } }));
    const rolledBack = await pool.query("SELECT id FROM insurai_demo.conversations WHERE id = $1", [failedSession]);
    assert.equal(rolledBack.rowCount, 0);
    const pending = await pool.query("SELECT state, response FROM insurai_demo.interaction_requests WHERE id = $1", [failed.reservation.id]);
    assert.equal(pending.rows[0].state, "PENDING");
    assert.equal(pending.rows[0].response, null);
    const voice = await reserveRequest(pool, principal, "chat", randomUUID(), hash);
    if (voice.status !== "RESERVED") throw new Error("Expected voice reservation");
    await assert.rejects(completeRequest(pool, voice.reservation, { ...trace, response: { ...response, channel: "VOICE", candidateResponse: "must not leak" } }), /Invalid trace/);
  } finally { await pool.end(); }
});
