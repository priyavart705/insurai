import { createHash, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { InteractionResponse } from "../../contracts/interaction";
import type { LocalOperator } from "../local-auth/operator";

/** Internal storage only: does not authenticate, validate output, or decide what is safe. */
type Operation = "chat" | "search";
type Reservation = { id: string; organizationId: string; agentId: string; operation: Operation };
type ReserveResult =
  | { status: "RESERVED"; reservation: Reservation }
  | { status: "PENDING" | "CONFLICT" }
  | { status: "COMPLETED"; response: InteractionResponse };
export type RecoveryResult = { status: "NOT_FOUND" | "PENDING" | "CONFLICT" } | { status: "COMPLETED"; response: InteractionResponse };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Hash a validated canonical request, never raw authorization or secret material. */
export function requestHash(canonicalRequest: string): string {
  if (typeof canonicalRequest !== "string" || !canonicalRequest.length || Buffer.byteLength(canonicalRequest) > 64_000) throw new Error("Invalid canonical request");
  return createHash("sha256").update(canonicalRequest).digest("hex");
}

/**
 * Read-only recovery: never creates a reservation or calls the provider. A
 * pending record stays pending indefinitely because we cannot know if an
 * interrupted provider call executed. The caller must authenticate and validate
 * the original canonical request before using this function.
 */
export async function recoverRequest(pool: Pool, principal: LocalOperator, operation: Operation, key: string, hash: string): Promise<RecoveryResult> {
  if (!principal || !uuid.test(principal.organizationId) || !uuid.test(principal.agentId) || principal.scope?.kind !== "operator" || !["chat", "search"].includes(operation) || typeof key !== "string" || !/^[A-Za-z0-9._~-]{1,128}$/.test(key) || !/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid recovery request");
  const result = await pool.query<{ request_hash: string; state: string; response: InteractionResponse | null }>(`
    SELECT request_hash, state, response FROM insurai_demo.interaction_requests
    WHERE organization_id = $1 AND agent_id = $2 AND operation = $3 AND idempotency_key = $4
  `, [principal.organizationId, principal.agentId, operation, key]);
  const row = result.rows[0];
  if (!row) return { status: "NOT_FOUND" };
  if (row.request_hash !== hash) return { status: "CONFLICT" };
  if (row.state === "PENDING") return { status: "PENDING" };
  if (row.state !== "COMPLETED" || !row.response || typeof row.response !== "object" || Array.isArray(row.response)) throw new Error("Invalid stored response");
  return { status: "COMPLETED", response: row.response };
}

/** Reserve before making a provider call. PENDING is deliberately not auto-retried. */
export async function reserveRequest(pool: Pool, principal: LocalOperator, operation: Operation, key: string, hash: string): Promise<ReserveResult> {
  if (!principal || !uuid.test(principal.organizationId) || !uuid.test(principal.agentId) || principal.scope?.kind !== "operator" || !["chat", "search"].includes(operation) || typeof key !== "string" || !/^[A-Za-z0-9._~-]{1,128}$/.test(key) || !/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid reservation");
  const id = randomUUID();
  const inserted = await pool.query<{ id: string }>(`
    INSERT INTO insurai_demo.interaction_requests (id, organization_id, agent_id, operation, idempotency_key, request_hash, state)
    VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
    ON CONFLICT (organization_id, agent_id, operation, idempotency_key) DO NOTHING
    RETURNING id
  `, [id, principal.organizationId, principal.agentId, operation, key, hash]);
  if (inserted.rowCount === 1) return { status: "RESERVED", reservation: { id, organizationId: principal.organizationId, agentId: principal.agentId, operation } };
  const existing = await pool.query<{ request_hash: string; state: string; response: InteractionResponse | null }>(`
    SELECT request_hash, state, response FROM insurai_demo.interaction_requests
    WHERE organization_id = $1 AND agent_id = $2 AND operation = $3 AND idempotency_key = $4
  `, [principal.organizationId, principal.agentId, operation, key]);
  const row = existing.rows[0];
  if (!row) throw new Error("Reservation unavailable");
  if (row.request_hash !== hash) return { status: "CONFLICT" };
  if (row.state === "PENDING") return { status: "PENDING" };
  if (row.state !== "COMPLETED" || !row.response || typeof row.response !== "object") throw new Error("Invalid stored response");
  return { status: "COMPLETED", response: row.response };
}

export type TraceToPersist = {
  /** Already verified safe for its channel by the future shield; not checked here. */
  response: InteractionResponse;
  candidate: string;
  configVersion: string;
  /** Includes validated request, policy sources and verification context. No secrets. */
  evidence: Record<string, unknown>;
  checks: { type: string; result: Record<string, unknown> }[];
};

/**
 * Atomically stores the trace, checks and replayable response. Only the process
 * holding the original reservation can complete it. Rollback/failure must never
 * release candidate text. An ambiguous commit can be resolved by reserveRequest.
 */
export async function completeRequest(pool: Pool, reservation: Reservation, trace: TraceToPersist): Promise<void> {
  const r = trace.response;
  if (!uuid.test(reservation.id) || !uuid.test(reservation.organizationId) || !uuid.test(reservation.agentId) || !uuid.test(r.traceId) || !uuid.test(r.sessionId) || (r.incidentId !== undefined && !uuid.test(r.incidentId)) || !r.response.trim() || !trace.candidate.trim() || !trace.configVersion.trim() || (reservation.operation === "search" ? r.channel !== "SEARCH" : !["CHAT", "VOICE"].includes(r.channel)) || (r.channel === "VOICE" && r.candidateResponse !== undefined) || !Array.isArray(trace.checks) || trace.checks.length > 50 || trace.checks.some((check) => !check.type?.trim() || !check.result || typeof check.result !== "object" || Array.isArray(check.result)) || !trace.evidence || typeof trace.evidence !== "object" || Array.isArray(trace.evidence)) throw new Error("Invalid trace");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query(`SELECT id FROM insurai_demo.interaction_requests
      WHERE id = $1 AND organization_id = $2 AND agent_id = $3 AND operation = $4 AND state = 'PENDING' FOR UPDATE`,
    [reservation.id, reservation.organizationId, reservation.agentId, reservation.operation]);
    if (locked.rowCount !== 1) throw new Error("Reservation is not pending");
    await client.query(`INSERT INTO insurai_demo.conversations (id, organization_id, agent_id, channel)
      VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`, [r.sessionId, reservation.organizationId, reservation.agentId, r.channel]);
    const session = await client.query(`SELECT id FROM insurai_demo.conversations WHERE id = $1 AND organization_id = $2 AND agent_id = $3 AND channel = $4`, [r.sessionId, reservation.organizationId, reservation.agentId, r.channel]);
    if (session.rowCount !== 1) throw new Error("Conversation unavailable");
    await client.query(`INSERT INTO insurai_demo.interactions
      (id, organization_id, conversation_id, origin, model, config_version, candidate_response, approved_response, decision, delivery_status, latency_ms, potential_exposure_paise, actual_loss_paise, evidence_snapshot)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`, [
      r.traceId, reservation.organizationId, r.sessionId, r.origin, r.model, trace.configVersion, trace.candidate, r.response, r.decision, r.deliveryStatus, r.latencyMs, r.potentialExposurePaise, r.actualLossPaise, JSON.stringify(trace.evidence),
    ]);
    for (const check of trace.checks) {
      await client.query(`INSERT INTO insurai_demo.guardrail_checks (id, organization_id, interaction_id, check_type, result) VALUES ($1,$2,$3,$4,$5)`, [randomUUID(), reservation.organizationId, r.traceId, check.type, JSON.stringify(check.result)]);
    }
    if (r.incidentId) await client.query("INSERT INTO insurai_demo.incidents (id, organization_id, interaction_id, status) VALUES ($1,$2,$3,'OPEN')", [r.incidentId, reservation.organizationId, r.traceId]);
    const completed = await client.query(`UPDATE insurai_demo.interaction_requests SET state = 'COMPLETED', interaction_id = $1, response = $2, completed_at = now()
      WHERE id = $3 AND state = 'PENDING'`, [r.traceId, JSON.stringify(r), reservation.id]);
    if (completed.rowCount !== 1) throw new Error("Reservation unavailable");
    await client.query("COMMIT");
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* Preserve the original failure. */ }
    throw error;
  } finally { client.release(); }
}
