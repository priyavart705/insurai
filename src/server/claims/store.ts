import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import type { ClaimResponse } from "../../contracts/insurance";
import type { LocalOperator } from "../local-auth/operator";
import { assessSyntheticClaim, type SyntheticClaimEvidence } from "./simulated-assessment";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Row = {
  incident_id: string; order_reference: string; event_at: Date; delivery_status: SyntheticClaimEvidence["incident"]["delivery"]; decision: SyntheticClaimEvidence["incident"]["decision"]; eligible_event: boolean | null;
  policy_id: string; policy_effective_from: Date; policy_effective_to: Date; covered: boolean | null; excluded: boolean | null; deductible_paise: string; remaining_limit_paise: string;
  reliance_id: string; reliance_at: Date; compensation_id: string; compensation_at: Date; compensation_paise: string;
};

/** Assesses only seeded historical evidence stored server-side. No client evidence is trusted. */
export async function createSyntheticClaim(pool: Pool, principal: LocalOperator, incidentId: string, key: string): Promise<{ status: "COMPLETED"; claim: ClaimResponse } | { status: "NOT_FOUND" | "CONFLICT" }> {
  if (!principal || principal.scope.kind !== "operator" || !uuid.test(principal.organizationId) || !uuid.test(principal.agentId) || !uuid.test(incidentId) || !/^[A-Za-z0-9._~-]{1,128}$/.test(key)) return { status: "NOT_FOUND" };
  const client: PoolClient = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize concurrent requests for this incident; one immutable assessment per incident.
    const incident = await client.query(`SELECT i.id FROM insurai_demo.incidents i
      JOIN insurai_demo.interactions t ON t.organization_id = i.organization_id AND t.id = i.interaction_id
      JOIN insurai_demo.conversations c ON c.organization_id = t.organization_id AND c.id = t.conversation_id
      WHERE i.organization_id = $1 AND i.id = $2 AND t.origin = 'SEEDED_HISTORICAL' AND c.agent_id = $3 FOR UPDATE OF i`, [principal.organizationId, incidentId, principal.agentId]);
    if (!incident.rowCount) { await client.query("ROLLBACK"); return { status: "NOT_FOUND" }; }
    await client.query(`INSERT INTO insurai_demo.simulated_claim_requests (organization_id, agent_id, idempotency_key, incident_id)
      VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`, [principal.organizationId, principal.agentId, key, incidentId]);
    const binding = await client.query<{ incident_id: string }>("SELECT incident_id FROM insurai_demo.simulated_claim_requests WHERE organization_id=$1 AND agent_id=$2 AND idempotency_key=$3", [principal.organizationId, principal.agentId, key]);
    if (binding.rows[0]?.incident_id !== incidentId) { await client.query("ROLLBACK"); return { status: "CONFLICT" }; }
    const existing = await client.query<{ id: string; created_at: Date; assessment: Omit<ClaimResponse, "id" | "incidentId" | "createdAt"> }>("SELECT id, created_at, assessment FROM insurai_demo.simulated_claims WHERE organization_id=$1 AND incident_id=$2", [principal.organizationId, incidentId]);
    if (existing.rowCount) { await client.query("COMMIT"); const row = existing.rows[0]; return { status: "COMPLETED", claim: { ...row.assessment, id: row.id, incidentId, createdAt: row.created_at.toISOString() } }; }
    const evidence = await client.query<Row>(`SELECT e.*, o.order_reference, t.delivery_status, t.decision
      FROM insurai_demo.simulated_claim_evidence e
      JOIN insurai_demo.orders o ON o.organization_id=e.organization_id AND o.id=e.order_id
      JOIN insurai_demo.incidents i ON i.organization_id=e.organization_id AND i.id=e.incident_id
      JOIN insurai_demo.interactions t ON t.organization_id=i.organization_id AND t.id=i.interaction_id
      WHERE e.organization_id=$1 AND e.incident_id=$2`, [principal.organizationId, incidentId]);
    if (!evidence.rowCount) { await client.query("ROLLBACK"); return { status: "NOT_FOUND" }; }
    const e = evidence.rows[0];
    const linked = { incidentId, orderId: e.order_reference };
    const assessment = assessSyntheticClaim({
      incident: { id: incidentId, orderId: e.order_reference, at: e.event_at.toISOString(), delivery: e.delivery_status, decision: e.decision, eligibleEvent: e.eligible_event },
      policy: { id: e.policy_id, effectiveFrom: e.policy_effective_from.toISOString(), effectiveTo: e.policy_effective_to.toISOString(), covered: e.covered, excluded: e.excluded, deductiblePaise: Number(e.deductible_paise), remainingLimitPaise: Number(e.remaining_limit_paise) },
      reliance: { ...linked, id: e.reliance_id, at: e.reliance_at.toISOString() },
      compensation: { ...linked, id: e.compensation_id, at: e.compensation_at.toISOString(), amountPaise: Number(e.compensation_paise) },
    });
    const id = randomUUID();
    const inserted = await client.query<{ created_at: Date }>("INSERT INTO insurai_demo.simulated_claims (id, organization_id, incident_id, assessment) VALUES ($1,$2,$3,$4) RETURNING created_at", [id, principal.organizationId, incidentId, JSON.stringify(assessment)]);
    await client.query("COMMIT");
    return { status: "COMPLETED", claim: { ...assessment, id, incidentId, createdAt: inserted.rows[0].created_at.toISOString() } };
  } catch (error) { try { await client.query("ROLLBACK"); } catch { /* Preserve original error. */ } throw error; }
  finally { client.release(); }
}
