import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { getLocalHistoricalIncident, getLocalRadar } from "./local-radar";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const historical = "00000000-0000-4000-8000-000000000501";
test("local Radar separates origins, scopes records and exposes only synthetic historical evidence", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url), host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  try {
    const data = await getLocalRadar(pool, principal, "SEEDED_HISTORICAL");
    const found = data.incidents.find((item) => item.id === historical);
    assert.ok(found); assert.equal(found.origin, "SEEDED_HISTORICAL"); assert.equal(found.orderId, "NC-1004"); assert.equal(found.actualLossPaise, 1_500_000);
    assert.ok(data.totalInteractions >= 1); assert.ok(data.totalIncidents >= 1);
    assert.ok(!JSON.stringify(data).includes("candidate"));
    const detail = await getLocalHistoricalIncident(pool, principal, historical);
    assert.ok(detail); assert.equal(detail.compensation.amountPaise, 1_500_000); assert.equal(detail.policy.deductiblePaise, 200_000); assert.equal(detail.incident.deliveryStatus, "DELIVERED");
    assert.ok(!JSON.stringify(detail).includes("candidate"));
    const foreign = { ...principal, agentId: randomUUID() };
    assert.equal((await getLocalRadar(pool, foreign, "SEEDED_HISTORICAL")).totalInteractions, 0);
    assert.equal(await getLocalHistoricalIncident(pool, foreign, historical), null);
    assert.equal(await getLocalHistoricalIncident(pool, principal, randomUUID()), null);
    assert.ok(!(await getLocalRadar(pool, principal, "LIVE")).incidents.some((i) => i.id === historical));
    await assert.rejects(getLocalRadar(pool, principal, "LIVE", historical));
  } finally { await pool.end(); }
});

test("incident pagination is stable at sub-millisecond timestamps", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url), host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  try {
    const agent = randomUUID(), session = randomUUID();
    const isolated = { ...principal, agentId: agent };
    await pool.query("INSERT INTO insurai_demo.agents (id, organization_id, name) VALUES ($1,$2,'pagination test')", [agent, principal.organizationId]);
    await pool.query("INSERT INTO insurai_demo.conversations (id, organization_id, agent_id, channel) VALUES ($1,$2,$3,'CHAT')", [session, principal.organizationId, agent]);
    const expected = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const trace = randomUUID(), incident = randomUUID(); expected.add(incident);
      await pool.query("INSERT INTO insurai_demo.interactions (id, organization_id, conversation_id, origin, model, config_version, candidate_response, approved_response, decision, delivery_status, latency_ms, evidence_snapshot) VALUES ($1,$2,$3,'BENCHMARK','test','test','hidden','approved','ALLOW','APPROVED',0,'{}')", [trace, principal.organizationId, session]);
      await pool.query("INSERT INTO insurai_demo.incidents (id, organization_id, interaction_id, status, created_at) VALUES ($1,$2,$3,'OPEN','2026-06-01T10:00:00.123456Z'::timestamptz + ($4 * interval '1 microsecond'))", [incident, principal.organizationId, trace, i]);
    }
    const first = await getLocalRadar(pool, isolated, "BENCHMARK");
    assert.equal(first.totalIncidents, 25); assert.equal(first.incidents.length, 20); assert.ok(first.nextCursor);
    const second = await getLocalRadar(pool, isolated, "BENCHMARK", first.nextCursor);
    assert.equal(second.incidents.length, 5); assert.equal(second.nextCursor, null);
    assert.deepEqual(new Set([...first.incidents, ...second.incidents].map((item) => item.id)), expected);
  } finally { await pool.end(); }
});
