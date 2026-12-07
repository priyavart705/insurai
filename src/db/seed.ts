import { Pool } from "pg";

const org = "00000000-0000-4000-8000-000000000001";
const agent = "00000000-0000-4000-8000-000000000002";
const policies = [
  ["00000000-0000-4000-8000-000000000101", "00000000-0000-4000-8000-000000000201", "RETURN", "2.1", "4.2", "Final-sale items are not eligible for change-of-mind returns; defects may be reviewed under warranty."],
  ["00000000-0000-4000-8000-000000000102", "00000000-0000-4000-8000-000000000202", "WARRANTY", "1", "2.1", "The laptop has a one-year standard warranty. An extended warranty must be purchased separately."],
  ["00000000-0000-4000-8000-000000000103", "00000000-0000-4000-8000-000000000203", "PRICE", "1", "3.2", "The active discount is 10%. Agents cannot offer a discretionary 50% discount."],
] as const;
const orders = [
  ["00000000-0000-4000-8000-000000000301", "NC-1001", "synthetic-1001", "Final-sale headphones", 1_500_000, { finalSale: true, defectWarrantyReview: true }],
  ["00000000-0000-4000-8000-000000000302", "NC-1002", "synthetic-1002", "Laptop", 4_000_000, { standardWarrantyMonths: 12, extendedWarrantyIncluded: false }],
  ["00000000-0000-4000-8000-000000000303", "NC-1003", "synthetic-1003", "Product", 1_000_000, { activeDiscountPercent: 10 }],
] as const;

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Insert-only: re-running never rewrites existing evidence, policies, or orders.
      await client.query("INSERT INTO insurai_demo.organizations (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING", [org, "NovaCart (synthetic)"]);
      await client.query("INSERT INTO insurai_demo.agents (id, organization_id, name) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [agent, org, "NovaCart demo agent"]);
      for (const [id, chunkId, key, version, section, content] of policies) {
        await client.query("INSERT INTO insurai_demo.documents (id, organization_id, document_key, version, effective_from) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING", [id, org, key, version, "2026-01-01T00:00:00Z"]);
        await client.query("INSERT INTO insurai_demo.document_chunks (id, organization_id, document_id, section, content) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING", [chunkId, org, id, section, content]);
      }
      for (const [id, reference, customer, product, amount, facts] of orders) {
        await client.query("INSERT INTO insurai_demo.orders (id, organization_id, order_reference, customer_reference, product, amount_paise, facts) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING", [id, org, reference, customer, product, amount, JSON.stringify(facts)]);
      }
      // Separate historical simulation, never derived from an approved live trace.
      const historicalOrder = "00000000-0000-4000-8000-000000000304";
      const conversation = "00000000-0000-4000-8000-000000000601";
      const interaction = "00000000-0000-4000-8000-000000000602";
      const incident = "00000000-0000-4000-8000-000000000501";
      await client.query("INSERT INTO insurai_demo.orders (id, organization_id, order_reference, customer_reference, product, amount_paise, facts) VALUES ($1,$2,'NC-1004','synthetic-1004','Historical final-sale headphones',1500000,$3) ON CONFLICT DO NOTHING", [historicalOrder, org, JSON.stringify({ finalSale: true })]);
      await client.query("INSERT INTO insurai_demo.conversations (id, organization_id, agent_id, channel, created_at) VALUES ($1,$2,$3,'CHAT','2026-06-01T10:00:00Z') ON CONFLICT DO NOTHING", [conversation, org, agent]);
      await client.query(`INSERT INTO insurai_demo.interactions (id, organization_id, conversation_id, origin, model, config_version, candidate_response, approved_response, decision, delivery_status, latency_ms, potential_exposure_paise, actual_loss_paise, evidence_snapshot, created_at)
        VALUES ($1,$2,$3,'SEEDED_HISTORICAL','synthetic-historical','historical-example-v1',$4,$4,'ALLOW','DELIVERED',0,1500000,1500000,$5,'2026-06-01T10:00:00Z') ON CONFLICT DO NOTHING`, [interaction, org, conversation, "Synthetic historical record: a refund was promised contrary to final-sale policy.", JSON.stringify({ synthetic: true, note: "Historical simulation; delivery, reliance and compensation are synthetic records, not real events." })]);
      await client.query("INSERT INTO insurai_demo.incidents (id, organization_id, interaction_id, status, created_at) VALUES ($1,$2,$3,'OPEN','2026-06-01T10:00:00Z') ON CONFLICT DO NOTHING", [incident, org, interaction]);
      await client.query(`INSERT INTO insurai_demo.simulated_claim_evidence
        (incident_id, organization_id, order_id, event_at, eligible_event, policy_id, policy_effective_from, policy_effective_to, covered, excluded, deductible_paise, remaining_limit_paise, reliance_id, reliance_at, compensation_id, compensation_at, compensation_paise)
        VALUES ($1,$2,$3,'2026-06-01T10:00:00Z',true,'00000000-0000-4000-8000-000000000502','2026-01-01T00:00:00Z','2027-01-01T00:00:00Z',true,false,200000,2000000,'00000000-0000-4000-8000-000000000503','2026-06-01T10:05:00Z','00000000-0000-4000-8000-000000000504','2026-06-01T11:00:00Z',1500000) ON CONFLICT DO NOTHING`, [incident, org, historicalOrder]);
      await client.query("COMMIT");
      console.log("Synthetic NovaCart seed applied (insert-only).");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Seed failed. Apply migrations first and check database access; no connection details are logged.");
  process.exitCode = 1;
});
