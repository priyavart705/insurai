import type { PoolClient } from "pg";

/**
 * Internal read-only knowledge access. This module does not authenticate anyone.
 * The caller must derive this context from verified server-side authentication,
 * authorize its scope, and never construct it from a request body or query string.
 */
export type KnowledgePrincipal = {
  organizationId: string;
  scope: { kind: "operator" } | { kind: "customer"; customerReference: string };
};

export type Queryable = Pick<PoolClient, "query">;
export type Source = { id: string; documentId: string; version: string; section: string; excerpt: string; effectiveAt: string };
type SearchResult =
  | { status: "MATCHED"; sources: Source[] }
  | { status: "NO_MATCH" | "INCOMPLETE"; sources: [] }
  | { status: "CONFLICT"; sources: []; documentKeys: string[] };
type OrderResult =
  | { status: "FOUND"; order: { reference: string; product: string; amountPaise: number; facts: Record<string, unknown> } }
  | { status: "NOT_FOUND" };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maxSources = 20;

function validatePrincipal(principal: KnowledgePrincipal): void {
  if (!principal || typeof principal.organizationId !== "string" || !uuid.test(principal.organizationId) || !principal.scope) throw new Error("Invalid server knowledge context");
  if (principal.scope.kind === "customer") {
    if (typeof principal.scope.customerReference !== "string" || !principal.scope.customerReference.trim() || principal.scope.customerReference.length > 256) throw new Error("Invalid server knowledge context");
  } else if (principal.scope.kind !== "operator") throw new Error("Invalid server knowledge context");
}

/** Server-selected requirement, not a user-provided list of authoritative policies. */
export type PolicyRequirement = { documentKey: string; section: string };
export type RequiredPolicyResult = {
  status: "REQUIREMENTS_MET" | "MISSING" | "CONFLICT" | "INCOMPLETE";
  sources: Source[];
  problems: { documentKey: string; section: string; reason: "NO_ACTIVE_DOCUMENT" | "OVERLAPPING_VERSIONS" | "MISSING_SECTION" | "INVALID_CONTENT" | "TOO_MANY_CHUNKS" }[];
};

/**
 * Fetch exact document/section requirements at a single database snapshot. This
 * checks only the supplied requirements, not that the policy set is applicable or
 * complete. Requirements and the timestamp must be selected by trusted server
 * logic, not by a client or untrusted model. Evidence remains untrusted content.
 */
export async function getRequiredPolicies(db: Queryable, principal: KnowledgePrincipal, requirements: PolicyRequirement[], at: Date): Promise<RequiredPolicyResult> {
  validatePrincipal(principal);
  if (!(at instanceof Date) || !Number.isFinite(at.getTime())) throw new Error("Invalid knowledge timestamp");
  if (!Array.isArray(requirements) || requirements.length < 1 || requirements.length > 12) throw new Error("Invalid policy requirements");
  const seen = new Set<string>();
  for (const requirement of requirements) {
    if (!requirement || typeof requirement.documentKey !== "string" || !/^[A-Z][A-Z0-9_-]{0,63}$/.test(requirement.documentKey) || typeof requirement.section !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(requirement.section)) throw new Error("Invalid policy requirements");
    const key = `${requirement.documentKey}\0${requirement.section}`;
    if (seen.has(key)) throw new Error("Duplicate policy requirement");
    seen.add(key);
  }

  const result = await db.query<{
    document_key: string; required_section: string; document_id: string | null; version: string | null;
    effective_from: Date | null; chunk_id: string | null; content: string | null;
  }>(`
    WITH requested AS (
      SELECT * FROM unnest($2::text[], $3::text[]) AS r(document_key, required_section)
    )
    SELECT r.document_key, r.required_section, d.id AS document_id, d.version,
           d.effective_from, c.id AS chunk_id, c.content
    FROM requested r
    LEFT JOIN insurai_demo.documents d
      ON d.organization_id = $1 AND d.document_key = r.document_key
      AND d.effective_from <= $4 AND (d.effective_to IS NULL OR d.effective_to > $4)
    LEFT JOIN insurai_demo.document_chunks c
      ON c.organization_id = d.organization_id AND c.document_id = d.id AND c.section = r.required_section
    ORDER BY r.document_key, r.required_section, d.id, c.id
    LIMIT $5
  `, [principal.organizationId, requirements.map((r) => r.documentKey), requirements.map((r) => r.section), at, maxSources + requirements.length + 1]);

  // At most one active document/section pair is expected per requirement. Do not
  // use a partial list when the bounded query was truncated.
  if (result.rows.length > maxSources + requirements.length) return { status: "INCOMPLETE", sources: [], problems: requirements.map((r) => ({ ...r, reason: "TOO_MANY_CHUNKS" })) };
  const sources: Source[] = [];
  const problems: RequiredPolicyResult["problems"] = [];
  for (const requirement of requirements) {
    const rows = result.rows.filter((row) => row.document_key === requirement.documentKey && row.required_section === requirement.section);
    const docs = new Set(rows.flatMap((row) => row.document_id ? [row.document_id] : []));
    let reason: RequiredPolicyResult["problems"][number]["reason"] | undefined;
    if (!docs.size) reason = "NO_ACTIVE_DOCUMENT";
    else if (docs.size > 1) reason = "OVERLAPPING_VERSIONS";
    else if (!rows.some((row) => row.chunk_id)) reason = "MISSING_SECTION";
    else if (rows.length !== 1 || !rows[0].content?.trim() || !rows[0].version?.trim() || !(rows[0].effective_from instanceof Date) || !Number.isFinite(rows[0].effective_from.getTime())) reason = "INVALID_CONTENT";
    if (reason) { problems.push({ ...requirement, reason }); continue; }
    const row = rows[0];
    sources.push({ id: row.chunk_id!, documentId: requirement.documentKey, version: row.version!, section: requirement.section, excerpt: row.content!, effectiveAt: row.effective_from!.toISOString() });
  }
  if (problems.length) {
    const status = problems.some((p) => p.reason === "OVERLAPPING_VERSIONS") ? "CONFLICT" : problems.some((p) => p.reason === "INVALID_CONTENT") ? "INCOMPLETE" : "MISSING";
    return { status, sources: [], problems };
  }
  return { status: "REQUIREMENTS_MET", sources, problems: [] };
}

/** Tokenized, bounded OR search; never interpret user text as tsquery syntax. */
export function keywordQuery(text: string): string | null {
  if (typeof text !== "string" || !text.trim() || text.length > 4000) throw new Error("Invalid knowledge query");
  const terms = new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).slice(0, 32).map((term) => term.slice(0, 64)));
  // A refund question should also retrieve the return policy; this is retrieval,
  // not a policy decision or a guarantee that other relevant documents were found.
  if (terms.has("refund") || terms.has("refunds")) terms.add("return");
  return terms.size ? [...terms].join(" | ") : null;
}

/**
 * Returns matching excerpts, not an answer or a safety decision. Full-text ranking
 * is best-effort, English-only, and does not prove completeness or detect every
 * contradiction. Callers must independently check applicability and coverage.
 */
export async function searchPolicies(db: Queryable, principal: KnowledgePrincipal, text: string, at: Date): Promise<SearchResult> {
  validatePrincipal(principal);
  if (!(at instanceof Date) || !Number.isFinite(at.getTime())) throw new Error("Invalid knowledge timestamp");
  const query = keywordQuery(text);
  if (!query) return { status: "NO_MATCH", sources: [] };

  const result = await db.query<{
    chunk_id: string; document_key: string; version: string; section: string; content: string; effective_from: Date; active_versions: string;
  }>(`
    WITH active_documents AS (
      SELECT d.*, count(*) OVER (PARTITION BY d.document_key) AS active_versions
      FROM insurai_demo.documents d
      WHERE d.organization_id = $1 AND d.effective_from <= $2
        AND (d.effective_to IS NULL OR d.effective_to > $2)
    ), matches AS (
      SELECT c.id AS chunk_id, d.document_key, d.version, c.section, c.content,
             d.effective_from, d.active_versions,
             ts_rank_cd(to_tsvector('english', d.document_key || ' ' || c.content), to_tsquery('english', $3)) AS rank
      FROM active_documents d
      JOIN insurai_demo.document_chunks c ON c.organization_id = d.organization_id AND c.document_id = d.id
      WHERE to_tsvector('english', d.document_key || ' ' || c.content) @@ to_tsquery('english', $3)
    )
    SELECT * FROM matches ORDER BY rank DESC, document_key, version, section, chunk_id LIMIT $4
  `, [principal.organizationId, at, query, maxSources + 1]);

  if (result.rows.length > maxSources) return { status: "INCOMPLETE", sources: [] };
  const conflicts = [...new Set(result.rows.filter((row) => Number(row.active_versions) > 1).map((row) => row.document_key))];
  if (conflicts.length) return { status: "CONFLICT", sources: [], documentKeys: conflicts.sort() };
  if (!result.rows.length) return { status: "NO_MATCH", sources: [] };
  return { status: "MATCHED", sources: result.rows.map((row) => ({
    id: row.chunk_id,
    documentId: row.document_key,
    version: row.version,
    section: row.section,
    excerpt: row.content,
    effectiveAt: row.effective_from.toISOString(),
  })) };
}

/** Cross-organization and unauthorized customer references are indistinguishable from missing orders. */
export async function findOrder(db: Queryable, principal: KnowledgePrincipal, reference: string): Promise<OrderResult> {
  validatePrincipal(principal);
  if (typeof reference !== "string" || !reference.trim() || reference.length > 128) throw new Error("Invalid order reference");
  const customer = principal.scope.kind === "customer" ? principal.scope.customerReference : null;
  const result = await db.query<{ order_reference: string; product: string; amount_paise: string; facts: unknown }>(`
    SELECT order_reference, product, amount_paise, facts
    FROM insurai_demo.orders
    WHERE organization_id = $1 AND order_reference = $2
      AND ($3::text IS NULL OR customer_reference = $3)
    LIMIT 1
  `, [principal.organizationId, reference.trim(), customer]);
  const row = result.rows[0];
  if (!row) return { status: "NOT_FOUND" };
  const amount = Number(row.amount_paise);
  if (!Number.isSafeInteger(amount) || amount < 0 || !row.facts || typeof row.facts !== "object" || Array.isArray(row.facts)) throw new Error("Invalid stored order");
  return { status: "FOUND", order: { reference: row.order_reference, product: row.product, amountPaise: amount, facts: row.facts as Record<string, unknown> } };
}
