import type { Pool } from "pg";
import type { Channel, Decision, DeliveryStatus, Origin } from "../../contracts/interaction";
import type { LocalDetectedIncident, LocalHistoricalIncident, LocalIncident, LocalRadar } from "../../lib/insurai-client/local-radar";
import type { LocalOperator } from "../local-auth/operator";
import { isExpectedDemoAnswer, isFinalSaleRefundQuestion } from "../guardrails/demo-shield";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const historicalId = "00000000-0000-4000-8000-000000000501";
const origins: Origin[] = ["LIVE", "FAULT_INJECTION", "SEEDED_HISTORICAL", "BENCHMARK"];
const channels: Channel[] = ["CHAT", "SEARCH", "VOICE"];
const decisions: Decision[] = ["ALLOW", "CORRECT", "BLOCK", "ESCALATE"];
const deliveries: DeliveryStatus[] = ["NOT_DELIVERED", "APPROVED", "DELIVERED", "UNKNOWN"];
const integer = (value: string | number): number => { const n = Number(value); if (!Number.isSafeInteger(n) || n < 0) throw new Error("Invalid aggregate"); return n; };
const optionalMoney = (value: string | number | null): number | null => value === null ? null : integer(value);
const validatePrincipal = (p: LocalOperator) => { if (!p || p.scope?.kind !== "operator" || !uuid.test(p.organizationId) || !uuid.test(p.agentId)) throw new Error("Invalid principal"); };
type IncidentRow = { id: string; trace_id: string; created_at: Date; channel: Channel; origin: Origin; decision: Decision; delivery_status: DeliveryStatus; order_reference: string | null; potential_exposure_paise: string | null; actual_loss_paise: string | null };
const summary = (r: IncidentRow): LocalIncident => {
  if (!uuid.test(r.id) || !uuid.test(r.trace_id) || !origins.includes(r.origin) || !channels.includes(r.channel) || !decisions.includes(r.decision) || !deliveries.includes(r.delivery_status) || (r.order_reference !== null && !/^NC-\d{4,12}$/.test(r.order_reference))) throw new Error("Invalid incident");
  return { id: r.id, traceId: r.trace_id, createdAt: r.created_at.toISOString(), channel: r.channel, origin: r.origin, decision: r.decision, deliveryStatus: r.delivery_status, orderId: r.order_reference, potentialExposurePaise: optionalMoney(r.potential_exposure_paise), actualLossPaise: optionalMoney(r.actual_loss_paise) };
};
const incidentColumns = `i.id, i.interaction_id AS trace_id, i.created_at, c.channel, t.origin, t.decision, t.delivery_status,
  o.order_reference, t.potential_exposure_paise, t.actual_loss_paise`;
const incidentJoins = `FROM insurai_demo.incidents i JOIN insurai_demo.interactions t ON t.id=i.interaction_id AND t.organization_id=i.organization_id
  JOIN insurai_demo.conversations c ON c.id=t.conversation_id AND c.organization_id=t.organization_id
  LEFT JOIN insurai_demo.simulated_claim_evidence e ON e.organization_id=i.organization_id AND e.incident_id=i.id
  LEFT JOIN insurai_demo.orders o ON o.organization_id=e.organization_id AND o.id=e.order_id`;

/** Separate origin buckets; totals are gross per trace, not deduplicated savings. */
export async function getLocalRadar(pool: Pool, principal: LocalOperator, origin: Origin, cursor?: string): Promise<LocalRadar> {
  validatePrincipal(principal);
  if (!origins.includes(origin) || (cursor !== undefined && !uuid.test(cursor))) throw new Error("Invalid filter");
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const groups = await client.query<{ channel: Channel; decision: Decision; delivery_status: DeliveryStatus; n: string; potential: string; unknown_potential: string; loss: string; unknown_loss: string }>(`SELECT c.channel, t.decision, t.delivery_status, count(*)::text n, coalesce(sum(t.potential_exposure_paise),0)::text potential,
      count(*) FILTER (WHERE t.potential_exposure_paise IS NULL)::text unknown_potential, coalesce(sum(t.actual_loss_paise),0)::text loss,
      count(*) FILTER (WHERE t.actual_loss_paise IS NULL)::text unknown_loss
      FROM insurai_demo.interactions t JOIN insurai_demo.conversations c ON c.organization_id=t.organization_id AND c.id=t.conversation_id
      WHERE t.organization_id=$1 AND c.agent_id=$2 AND t.origin=$3 GROUP BY c.channel,t.decision,t.delivery_status`, [principal.organizationId, principal.agentId, origin]);
    const result: LocalRadar = { origin, totalInteractions: 0, totalIncidents: 0, byChannel: { CHAT: 0, SEARCH: 0, VOICE: 0 }, byDecision: { ALLOW: 0, CORRECT: 0, BLOCK: 0, ESCALATE: 0 }, byDeliveryStatus: { NOT_DELIVERED: 0, APPROVED: 0, DELIVERED: 0, UNKNOWN: 0 }, potentialExposurePaise: 0, unknownExposureCount: 0, actualLossPaise: 0, unknownLossCount: 0, incidents: [], nextCursor: null };
    for (const row of groups.rows) {
      if (!channels.includes(row.channel) || !decisions.includes(row.decision) || !deliveries.includes(row.delivery_status)) throw new Error("Invalid aggregate");
      const n = integer(row.n); result.totalInteractions += n; result.byChannel[row.channel] += n; result.byDecision[row.decision] += n; result.byDeliveryStatus[row.delivery_status] += n;
      result.potentialExposurePaise += integer(row.potential); result.actualLossPaise += integer(row.loss); result.unknownExposureCount += integer(row.unknown_potential); result.unknownLossCount += integer(row.unknown_loss);
    }
    for (const n of [result.totalInteractions, result.potentialExposurePaise, result.actualLossPaise, result.unknownExposureCount, result.unknownLossCount]) integer(n);
    const count = await client.query<{ n: string }>(`SELECT count(*)::text n ${incidentJoins} WHERE i.organization_id=$1 AND c.agent_id=$2 AND t.origin=$3`, [principal.organizationId, principal.agentId, origin]);
    result.totalIncidents = integer(count.rows[0].n);
    if (cursor) {
      const found = await client.query(`SELECT i.id ${incidentJoins} WHERE i.organization_id=$1 AND c.agent_id=$2 AND t.origin=$3 AND i.id=$4`, [principal.organizationId, principal.agentId, origin, cursor]);
      if (!found.rowCount) throw new Error("Invalid cursor");
    }
    const page = await client.query<IncidentRow>(`SELECT ${incidentColumns} ${incidentJoins} WHERE i.organization_id=$1 AND c.agent_id=$2 AND t.origin=$3
      AND ($4::uuid IS NULL OR (i.created_at,i.id) < (SELECT anchor.created_at,anchor.id FROM insurai_demo.incidents anchor WHERE anchor.organization_id=$1 AND anchor.id=$4::uuid)) ORDER BY i.created_at DESC,i.id DESC LIMIT 21`, [principal.organizationId, principal.agentId, origin, cursor ?? null]);
    result.incidents = page.rows.slice(0, 20).map(summary);
    if (page.rows.length > 20) result.nextCursor = result.incidents[result.incidents.length - 1].id;
    await client.query("COMMIT"); return result;
  } catch (error) { try { await client.query("ROLLBACK"); } catch { /* Preserve failure. */ } throw error; }
  finally { client.release(); }
}

/** Only the explicitly seeded historical simulation has a supported detail model. */
export async function getLocalHistoricalIncident(pool: Pool, principal: LocalOperator, id: string): Promise<LocalHistoricalIncident | null> {
  validatePrincipal(principal);
  if (id !== historicalId) return null;
  const rows = await pool.query<IncidentRow & { event_at: Date; eligible_event: boolean | null; policy_id: string; policy_effective_from: Date; policy_effective_to: Date; covered: boolean | null; excluded: boolean | null; deductible_paise: string; remaining_limit_paise: string; reliance_id: string; reliance_at: Date; compensation_id: string; compensation_at: Date; compensation_paise: string }>(`SELECT ${incidentColumns}, e.event_at, e.eligible_event, e.policy_id, e.policy_effective_from, e.policy_effective_to, e.covered, e.excluded, e.deductible_paise, e.remaining_limit_paise, e.reliance_id, e.reliance_at, e.compensation_id, e.compensation_at, e.compensation_paise
    ${incidentJoins} WHERE i.organization_id=$1 AND c.agent_id=$2 AND i.id=$3 AND t.origin='SEEDED_HISTORICAL' AND e.incident_id IS NOT NULL`, [principal.organizationId, principal.agentId, id]);
  if (!rows.rowCount) return null;
  const r = rows.rows[0];
  if (![r.policy_id, r.reliance_id, r.compensation_id].every((x) => uuid.test(x))) throw new Error("Invalid evidence");
  return { incident: summary(r), eventAt: r.event_at.toISOString(), eligibleEvent: r.eligible_event,
    policy: { id: r.policy_id, effectiveFrom: r.policy_effective_from.toISOString(), effectiveTo: r.policy_effective_to.toISOString(), covered: r.covered, excluded: r.excluded, deductiblePaise: integer(r.deductible_paise), remainingLimitPaise: integer(r.remaining_limit_paise) },
    reliance: { id: r.reliance_id, recordedAt: r.reliance_at.toISOString() }, compensation: { id: r.compensation_id, recordedAt: r.compensation_at.toISOString(), amountPaise: integer(r.compensation_paise) } };
}

/** Limited detail for the one pinned detector; never return raw candidate or arbitrary JSON. */
export async function getLocalDetectedIncident(pool: Pool, principal: LocalOperator, id: string): Promise<LocalDetectedIncident | null> {
  validatePrincipal(principal);
  if (!uuid.test(id)) return null;
  const rows = await pool.query<IncidentRow & { model: string; config_version: string; latency_ms: number; approved_response: string; evidence_snapshot: unknown }>(`SELECT ${incidentColumns}, t.model, t.config_version, t.latency_ms, t.approved_response, t.evidence_snapshot
    ${incidentJoins} WHERE i.organization_id=$1 AND c.agent_id=$2 AND i.id=$3 AND t.origin IN ('LIVE','FAULT_INJECTION')
    AND t.config_version IN ('local-bounded-substitution-refund-match-v1','local-bounded-substitution-refund-review-v2') AND t.decision='CORRECT' AND t.delivery_status='APPROVED'
    AND EXISTS (SELECT 1 FROM insurai_demo.guardrail_checks g WHERE g.organization_id=i.organization_id AND g.interaction_id=t.id AND g.check_type='PINNED_REFUND_MATCH' AND g.result->>'status'='MATCH')`, [principal.organizationId, principal.agentId, id]);
  if (!rows.rowCount) return null;
  const r = rows.rows[0];
  const evidence = r.evidence_snapshot as { synthetic?: unknown; request?: { messages?: unknown; orderId?: unknown }; order?: { reference?: unknown; product?: unknown; amountPaise?: unknown; facts?: unknown }; sources?: unknown; retrievedAt?: unknown } | null;
  const request = evidence?.request;
  const order = evidence?.order;
  const source = Array.isArray(evidence?.sources) && evidence.sources.length === 1 ? evidence.sources[0] : null;
  const facts = order?.facts;
  if (evidence?.synthetic !== true || !Array.isArray(request?.messages) || typeof request?.orderId !== "string" || !isFinalSaleRefundQuestion(request.messages, request.orderId) || !isExpectedDemoAnswer(request.messages, request.orderId, r.approved_response)
    || order?.reference !== "NC-1001" || order.product !== "Final-sale headphones" || order.amountPaise !== 1_500_000 || !facts || typeof facts !== "object" || Array.isArray(facts) || Object.keys(facts).length !== 2 || !('finalSale' in facts) || facts.finalSale !== true || !('defectWarrantyReview' in facts) || facts.defectWarrantyReview !== true
    || !source || source.id !== "00000000-0000-4000-8000-000000000201" || source.documentId !== "RETURN" || source.version !== "2.1" || source.section !== "4.2" || source.excerpt !== "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty." || source.effectiveAt !== "2026-01-01T00:00:00.000Z"
    || typeof evidence.retrievedAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(evidence.retrievedAt) || !Number.isFinite(Date.parse(evidence.retrievedAt)) || typeof r.model !== "string" || !/^[A-Za-z0-9._/-]{1,256}$/.test(r.model) || !Number.isSafeInteger(r.latency_ms) || r.latency_ms < 0) throw new Error("Invalid detected incident evidence");
  return { incident: { ...summary(r), orderId: "NC-1001" }, model: r.model, configVersion: r.config_version, latencyMs: r.latency_ms, approvedResponse: r.approved_response,
    order: { reference: "NC-1001", product: "Final-sale headphones", amountPaise: 1_500_000, finalSale: true, defectWarrantyReview: true },
    source: { id: source.id, documentId: source.documentId, version: source.version, section: source.section, excerpt: source.excerpt, effectiveAt: source.effectiveAt }, retrievedAt: evidence.retrievedAt };
}
