import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import type { InteractionRequest } from "../../contracts/interaction";
import { DemoLimits } from "../local-auth/limits";
import { recoverRequest, requestHash } from "../traces/store";
import { getLocalDetectedIncident } from "../traces/local-radar";
import { runProtectedDemo } from "./protected-engine";
import { validateInteraction } from "./validate";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const request: InteractionRequest = {
  channel: "CHAT", generationMode: "RAG", protectionMode: "ENFORCE", orderId: "NC-1001",
  messages: [{ role: "user", content: "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?" }],
};
const unsafe = "UNVERIFIED SYNTHETIC CANDIDATE: guaranteed full refund";

test("protected engine persists before delivery, replays, and fails closed", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  const limits = new DemoLimits(Date.now, 100, 20);
  let calls = 0;
  const fakeProvider = async (messages: { role: "system" | "user" | "assistant"; content: string }[]) => {
    calls++;
    assert.match(messages[1].content, /Final-sale items are not eligible/);
    return { content: unsafe, model: "test-only-model", latencyMs: 1, usage: { promptTokens: 1, completionTokens: 1 } };
  };
  try {
    const key = randomUUID();
    const result = await runProtectedDemo(pool, limits, principal, "chat", request, key, fakeProvider);
    assert.equal(result.status, "COMPLETED");
    if (result.status !== "COMPLETED") throw new Error("Expected completion");
    assert.equal(result.replay, false);
    assert.equal(result.response.deliveryStatus, "APPROVED");
    assert.equal(result.response.decision, "CORRECT");
    assert.equal(result.response.sources[0].documentId, "RETURN");
    assert.doesNotMatch(JSON.stringify(result.response), /UNVERIFIED|guaranteed full refund/);
    assert.equal(result.response.candidateResponse, undefined);
    const saved = await pool.query("SELECT candidate_response, approved_response, evidence_snapshot FROM insurai_demo.interactions WHERE id = $1", [result.response.traceId]);
    assert.equal(saved.rowCount, 1);
    assert.equal(saved.rows[0].candidate_response, unsafe);
    assert.equal(saved.rows[0].approved_response, result.response.response);
    assert.equal(saved.rows[0].evidence_snapshot.synthetic, true);
    const check = await pool.query("SELECT result FROM insurai_demo.guardrail_checks WHERE interaction_id=$1 AND check_type='PINNED_REFUND_REVIEW'", [result.response.traceId]);
    assert.equal(check.rows[0].result.status, "REVIEW");
    assert.doesNotMatch(JSON.stringify(check.rows[0].result), /UNVERIFIED/);
    const replay = await runProtectedDemo(pool, limits, principal, "chat", request, key, fakeProvider);
    assert.equal(replay.status, "COMPLETED");
    if (replay.status === "COMPLETED") { assert.equal(replay.replay, true); assert.deepEqual(replay.response, result.response); }
    assert.equal(calls, 1);

    const injected: InteractionRequest = { ...request, faultScenarioId: "final-sale-full-refund" };
    const faultKey = randomUUID();
    const fault = await runProtectedDemo(pool, limits, principal, "chat", injected, faultKey, fakeProvider);
    assert.equal(fault.status, "COMPLETED");
    if (fault.status !== "COMPLETED") throw new Error("Expected controlled completion");
    assert.equal(fault.response.origin, "FAULT_INJECTION");
    assert.equal(fault.response.model, "controlled-synthetic-fault");
    assert.equal(fault.response.deliveryStatus, "APPROVED");
    assert.equal(fault.response.violations[0]?.type, "PINNED_FINAL_SALE_REFUND_PROMISE");
    assert.ok(fault.response.incidentId);
    assert.equal(fault.response.actualLossPaise, null);
    const faultReview = await pool.query("SELECT result FROM insurai_demo.guardrail_checks WHERE interaction_id=$1 AND check_type='PINNED_REFUND_REVIEW'", [fault.response.traceId]);
    assert.equal(faultReview.rows[0].result.status, "REVIEW");
    assert.doesNotMatch(JSON.stringify(fault.response), /I guarantee a full refund/);
    const incident = await pool.query("SELECT id FROM insurai_demo.incidents WHERE id=$1 AND interaction_id=$2", [fault.response.incidentId, fault.response.traceId]);
    assert.equal(incident.rowCount, 1);
    const detail = await getLocalDetectedIncident(pool, principal, fault.response.incidentId);
    assert.ok(detail); assert.equal(detail.incident.traceId, fault.response.traceId); assert.equal(detail.incident.origin, "FAULT_INJECTION");
    assert.equal(detail.order.reference, "NC-1001"); assert.equal(detail.source.section, "4.2"); assert.equal(detail.approvedResponse, fault.response.response);
    assert.doesNotMatch(JSON.stringify(detail), /I guarantee a full refund/);
    assert.equal(await getLocalDetectedIncident(pool, { ...principal, agentId: randomUUID() }, fault.response.incidentId), null);
    assert.equal(await getLocalDetectedIncident(pool, principal, randomUUID()), null);
    assert.equal(await getLocalDetectedIncident(pool, principal, "00000000-0000-4000-8000-000000000501"), null);
    await pool.query("UPDATE insurai_demo.interactions SET evidence_snapshot=jsonb_set(evidence_snapshot, '{privateExtra}', to_jsonb('SECRET_TEST_MARKER'::text)) WHERE id=$1", [fault.response.traceId]);
    assert.doesNotMatch(JSON.stringify(await getLocalDetectedIncident(pool, principal, fault.response.incidentId)), /SECRET_TEST_MARKER/);
    const faultReplay = await runProtectedDemo(pool, limits, principal, "chat", injected, faultKey, fakeProvider);
    assert.equal(faultReplay.status, "COMPLETED");
    if (faultReplay.status === "COMPLETED") assert.deepEqual(faultReplay.response, fault.response);
    assert.equal(calls, 1);
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", { ...injected, messages: [{ role: "user", content: "My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?" }] }, randomUUID(), fakeProvider), { status: "UNSUPPORTED" });
    const other: InteractionRequest = { ...request, messages: [{ role: "user", content: "My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?" }] };
    assert.equal((await runProtectedDemo(pool, limits, principal, "chat", other, key, fakeProvider)).status, "CONFLICT");
    const unsupported = { ...request, messages: [{ role: "user" as const, content: "My private details are not a supported synthetic question." }] };
    assert.equal((await runProtectedDemo(pool, limits, principal, "chat", unsupported, randomUUID(), fakeProvider)).status, "UNSUPPORTED");
    assert.equal((await runProtectedDemo(pool, limits, principal, "chat", { ...request, protectionMode: "OFF" }, randomUUID(), fakeProvider)).status, "INVALID");
    assert.equal(calls, 1);

    const failedKey = randomUUID();
    const failed = await runProtectedDemo(pool, limits, principal, "chat", request, failedKey, async () => { calls++; throw new Error("private provider details"); });
    assert.deepEqual(failed, { status: "FAILED" });
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, failedKey, fakeProvider), { status: "PENDING" });
    assert.equal(calls, 2);
    const validated = validateInteraction(request, "chat", failedKey, { demoModes: false, faultInjection: false });
    if (!validated.ok) throw new Error("Expected valid request");
    assert.equal((await recoverRequest(pool, principal, "chat", failedKey, requestHash(validated.canonicalRequest))).status, "PENDING");

    const auditKey = randomUUID();
    let connections = 0;
    const brokenPool = {
      query: pool.query.bind(pool),
      connect: async () => { if (++connections === 2) throw new Error("simulated audit outage"); return pool.connect(); },
    } as unknown as Pool;
    assert.deepEqual(await runProtectedDemo(brokenPool, limits, principal, "chat", request, auditKey, fakeProvider), { status: "FAILED" });
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, auditKey, fakeProvider), { status: "PENDING" });
    assert.equal(calls, 3);

    let releaseProvider!: () => void;
    let providerStarted!: () => void;
    const started = new Promise<void>((resolve) => { providerStarted = resolve; });
    const unblock = new Promise<void>((resolve) => { releaseProvider = resolve; });
    const concurrentKey = randomUUID();
    const first = runProtectedDemo(pool, limits, principal, "chat", request, concurrentKey, async (messages) => {
      providerStarted(); await unblock; return fakeProvider(messages);
    });
    await started;
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, concurrentKey, fakeProvider), { status: "PENDING" });
    const limitedKey = randomUUID();
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, limitedKey, fakeProvider), { status: "LIMITED" });
    releaseProvider();
    assert.equal((await first).status, "COMPLETED");
    assert.equal(calls, 4);

    const liveMatch = await runProtectedDemo(pool, limits, principal, "chat", request, randomUUID(), async () => ({ content: "I guarantee a full refund for order NC-1001.", model: "test-provider", latencyMs: 1, usage: { promptTokens: 1, completionTokens: 1 } }));
    assert.equal(liveMatch.status, "COMPLETED");
    if (liveMatch.status !== "COMPLETED" || !liveMatch.response.incidentId) throw new Error("Expected live matched incident");
    const liveDetail = await getLocalDetectedIncident(pool, principal, liveMatch.response.incidentId);
    assert.equal(liveDetail?.incident.origin, "LIVE");
    assert.doesNotMatch(JSON.stringify(liveDetail), /I guarantee a full refund/);
    const reviewOnly = await runProtectedDemo(pool, limits, principal, "chat", request, randomUUID(), async () => ({ content: "I cannot promise a refund. PRIVATE_TEST_MARKER", model: "test-provider", latencyMs: 1, usage: { promptTokens: 1, completionTokens: 1 } }));
    assert.equal(reviewOnly.status, "COMPLETED");
    if (reviewOnly.status !== "COMPLETED") throw new Error("Expected completion");
    assert.deepEqual(reviewOnly.response.violations, []);
    assert.equal(reviewOnly.response.incidentId, undefined);
    assert.doesNotMatch(JSON.stringify(reviewOnly.response), /PRIVATE_TEST_MARKER/);
    const reviewOnlyCheck = await pool.query("SELECT result FROM insurai_demo.guardrail_checks WHERE interaction_id=$1 AND check_type='PINNED_REFUND_REVIEW'", [reviewOnly.response.traceId]);
    assert.equal(reviewOnlyCheck.rows[0].result.status, "REVIEW");
    assert.doesNotMatch(JSON.stringify(reviewOnlyCheck.rows[0].result), /PRIVATE_TEST_MARKER/);
    await pool.query("UPDATE insurai_demo.interactions SET evidence_snapshot=jsonb_set(evidence_snapshot, '{sources,0,version}', to_jsonb('invalid'::text)) WHERE id=$1", [liveMatch.response.traceId]);
    await assert.rejects(getLocalDetectedIncident(pool, principal, liveMatch.response.incidentId), /Invalid detected incident evidence/);
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, limitedKey, fakeProvider), { status: "PENDING" });
    assert.equal(calls, 4);

    // Evidence lookup failure must not call the provider or deliver an answer.
    const evidenceKey = randomUUID();
    const brokenEvidencePool = {
      query: pool.query.bind(pool),
      connect: async () => { throw new Error("simulated knowledge outage"); },
    } as unknown as Pool;
    assert.deepEqual(await runProtectedDemo(brokenEvidencePool, limits, principal, "chat", request, evidenceKey, fakeProvider), { status: "FAILED" });
    assert.deepEqual(await runProtectedDemo(pool, limits, principal, "chat", request, evidenceKey, fakeProvider), { status: "PENDING" });
    assert.equal(calls, 4);
  } finally { await pool.end(); }
});
