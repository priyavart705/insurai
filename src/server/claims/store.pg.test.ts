import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { createSyntheticClaim } from "./store";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const incident = "00000000-0000-4000-8000-000000000501";

test("historical synthetic claims persist once, replay and reject conflicts", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url), host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 5000 });
  try {
    const key = randomUUID();
    const results = await Promise.all(Array.from({ length: 6 }, () => createSyntheticClaim(pool, principal, incident, key)));
    assert.ok(results.every((item) => item.status === "COMPLETED"));
    const first = results[0];
    if (first.status !== "COMPLETED") throw new Error("Expected synthetic claim");
    assert.equal(first.claim.status, "HUMAN_REVIEW_PENDING");
    assert.equal(first.claim.recommendationPaise, 1_300_000);
    assert.equal(first.claim.simulation, true);
    assert.ok(results.every((item) => item.status === "COMPLETED" && item.claim.id === first.claim.id));
    const otherKey = await createSyntheticClaim(pool, principal, incident, randomUUID());
    assert.deepEqual(otherKey, first);
    const otherOrg = { ...principal, organizationId: randomUUID() };
    assert.equal((await createSyntheticClaim(pool, otherOrg, incident, key)).status, "NOT_FOUND");
    assert.equal((await createSyntheticClaim(pool, principal, randomUUID(), randomUUID())).status, "NOT_FOUND");
    const count = await pool.query("SELECT count(*)::int AS n FROM insurai_demo.simulated_claims WHERE organization_id=$1 AND incident_id=$2", [principal.organizationId, incident]);
    assert.equal(count.rows[0].n, 1);
    // Add a distinct synthetic historical incident solely to prove key conflicts.
    const trace = randomUUID(), conversation = randomUUID(), otherIncident = randomUUID();
    await pool.query("INSERT INTO insurai_demo.conversations (id, organization_id, agent_id, channel) VALUES ($1,$2,$3,'CHAT')", [conversation, principal.organizationId, principal.agentId]);
    await pool.query("INSERT INTO insurai_demo.interactions (id, organization_id, conversation_id, origin, model, config_version, candidate_response, approved_response, decision, delivery_status, latency_ms, evidence_snapshot) VALUES ($1,$2,$3,'SEEDED_HISTORICAL','test','test','synthetic','synthetic','ALLOW','DELIVERED',0,'{}')", [trace, principal.organizationId, conversation]);
    await pool.query("INSERT INTO insurai_demo.incidents (id, organization_id, interaction_id, status) VALUES ($1,$2,$3,'OPEN')", [otherIncident, principal.organizationId, trace]);
    assert.equal((await createSyntheticClaim(pool, principal, otherIncident, key)).status, "CONFLICT");
    assert.equal((await createSyntheticClaim(pool, principal, otherIncident, randomUUID())).status, "NOT_FOUND");
  } finally { await pool.end(); }
});
