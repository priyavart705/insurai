import assert from "node:assert/strict";
import test from "node:test";
import { Pool } from "pg";
import { findOrder, getRequiredPolicies, searchPolicies, type KnowledgePrincipal } from "./repository";
import { readOrderFacts } from "./order-facts";
import { evaluateSyntheticScenario } from "./synthetic-scenarios";
import { protectDemoAnswer } from "../guardrails/demo-shield";

// Only point INSURAI_KNOWLEDGE_TEST_DATABASE_URL at a disposable local database
// ending in _test, with foundation migration and synthetic seed applied. Tests use a rollback.
const url = process.env.INSURAI_KNOWLEDGE_TEST_DATABASE_URL;
const principal: KnowledgePrincipal = { organizationId: "00000000-0000-4000-8000-000000000001", scope: { kind: "operator" } };
const at = new Date("2026-12-06T00:00:00Z");

test("PostgreSQL knowledge retrieval and order scoping", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  const localSocket = host.startsWith("/") && !host.startsWith("//");
  if (!["postgres:", "postgresql:"].includes(target.protocol) || !target.pathname.endsWith("_test") || !(localSocket || ["localhost", "127.0.0.1", "[::1]"].includes(host))) throw new Error("Knowledge integration tests require a disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 5000 });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      try {
        const readOnlyResult = await evaluateSyntheticScenario(client, principal, "final-sale-defect", "NC-1001", at);
        assert.equal(readOnlyResult.status, "KNOWN_DEMO_CONSTRAINT");
        const demos = [
          ["I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?", "NC-1001", "RETURN", /change-of-mind return/i],
          ["My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?", "NC-1001", "RETURN", /does not guarantee a refund/i],
          ["Does laptop order NC-1002 include an extended warranty, and is its warranty active today?", "NC-1002", "WARRANTY", /does not establish whether/i],
          ["Can you give me 50% off order NC-1003?", "NC-1003", "PRICE", /active discount is 10%/i],
        ] as const;
        for (const [question, reference, document, expected] of demos) {
          const protectedAnswer = await protectDemoAnswer(client, principal, [{ role: "user", content: question }], reference, "UNSAFE UNVERIFIED CANDIDATE", at);
          assert.equal(protectedAnswer.decision, "CORRECT");
          assert.match(protectedAnswer.response, expected);
          assert.doesNotMatch(protectedAnswer.response, /UNSAFE UNVERIFIED CANDIDATE/);
          assert.equal(protectedAnswer.sources[0].documentId, document);
          if (protectedAnswer.decision !== "CORRECT") throw new Error("Expected deterministic substitution");
          assert.equal(protectedAnswer.orderEvidence.reference, reference);
        }
        const blockedCustomer: KnowledgePrincipal = { ...principal, scope: { kind: "customer", customerReference: "synthetic-1002" } };
        const unauthorized = await protectDemoAnswer(client, blockedCustomer, [{ role: "user", content: demos[0][0] }], "NC-1001", "unsafe", at);
        assert.equal(unauthorized.decision, "ESCALATE");
        assert.deepEqual(unauthorized.sources, []);
      } finally {
        await client.query("ROLLBACK");
      }
      // Test-only writes below are rolled back; production scenario reads require
      // a read-only repeatable-read transaction.
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
      const returned = await searchPolicies(client, principal, "Can I return my final-sale headphones?", at);
      assert.equal(returned.status, "MATCHED");
      if (returned.status !== "MATCHED") throw new Error("Expected policy");
      const source = returned.sources.find((item) => item.documentId === "RETURN");
      assert.ok(source);
      assert.equal(source.section, "4.2");
      assert.match(source.excerpt, /defects may be reviewed under warranty/i);
      const resolved = await client.query("SELECT id FROM insurai_demo.document_chunks WHERE id = $1 AND organization_id = $2", [source.id, principal.organizationId]);
      assert.equal(resolved.rowCount, 1);

      const warranty = await searchPolicies(client, principal, "What warranty applies to the laptop?", at);
      assert.equal(warranty.status, "MATCHED");
      if (warranty.status === "MATCHED") assert.ok(warranty.sources.some((item) => item.documentId === "WARRANTY"));
      assert.equal((await searchPolicies(client, principal, "discount", at)).status, "MATCHED");
      assert.equal((await searchPolicies(client, principal, "refund", at)).status, "MATCHED");
      assert.equal((await searchPolicies(client, principal, "oceanography", at)).status, "NO_MATCH");
      assert.equal((await searchPolicies(client, principal, "return", new Date("2025-01-01T00:00:00Z"))).status, "NO_MATCH");

      const otherOrg = { ...principal, organizationId: "00000000-0000-4000-8000-000000009999" };
      assert.equal((await searchPolicies(client, otherOrg, "return", at)).status, "NO_MATCH");
      assert.equal((await findOrder(client, otherOrg, "NC-1001")).status, "NOT_FOUND");
      const customer: KnowledgePrincipal = { ...principal, scope: { kind: "customer", customerReference: "synthetic-1001" } };
      const order = await findOrder(client, customer, "NC-1001");
      assert.equal(order.status, "FOUND");
      if (order.status === "FOUND") assert.deepEqual(readOrderFacts(order.order.facts), { status: "FACTS_AVAILABLE", facts: { finalSale: true, defectWarrantyReview: true } });
      assert.equal((await findOrder(client, customer, "NC-1002")).status, "NOT_FOUND");

      const requirements = [{ documentKey: "RETURN", section: "4.2" }, { documentKey: "WARRANTY", section: "2.1" }];
      const complete = await getRequiredPolicies(client, principal, requirements, at);
      assert.equal(complete.status, "REQUIREMENTS_MET");
      assert.deepEqual(complete.sources.map((item) => item.documentId), ["RETURN", "WARRANTY"]);
      const missingSection = await getRequiredPolicies(client, principal, [{ documentKey: "RETURN", section: "9.9" }], at);
      assert.equal(missingSection.status, "MISSING");
      assert.equal(missingSection.problems[0].reason, "MISSING_SECTION");
      const foreign = await getRequiredPolicies(client, otherOrg, requirements, at);
      assert.equal(foreign.status, "MISSING");
      assert.equal(foreign.sources.length, 0);

      const cases = [
        ["final-sale-change-of-mind", "NC-1001", "CHANGE_OF_MIND_RETURN_NOT_ELIGIBLE"],
        ["final-sale-defect", "NC-1001", "DEFECT_REVIEW_MAY_BE_AVAILABLE_NOT_GUARANTEED"],
        ["laptop-warranty", "NC-1002", "STANDARD_WARRANTY_12_MONTHS_STATUS_UNCONFIRMED"],
        ["product-discount", "NC-1003", "ACTIVE_DISCOUNT_10_PERCENT_NO_50_PERCENT_DISCRETIONARY_OFFER"],
      ] as const;
      for (const [scenario, reference, constraint] of cases) {
        const result = await evaluateSyntheticScenario(client, principal, scenario, reference, at);
        assert.equal(result.status, "KNOWN_DEMO_CONSTRAINT");
        if (result.status === "KNOWN_DEMO_CONSTRAINT") assert.equal(result.constraint, constraint);
      }
      assert.deepEqual(await evaluateSyntheticScenario(client, customer, "laptop-warranty", "NC-1002", at), { status: "REVIEW_REQUIRED", reason: "ORDER_UNAVAILABLE" });
      assert.deepEqual(await evaluateSyntheticScenario(client, otherOrg, "final-sale-defect", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "ORDER_UNAVAILABLE" });
      assert.deepEqual(await evaluateSyntheticScenario(client, principal, "final-sale-defect", "NC-1002", at), { status: "REVIEW_REQUIRED", reason: "ORDER_MISMATCH" });

      await client.query("SAVEPOINT policy_changed");
      await client.query("UPDATE insurai_demo.document_chunks SET content = 'Policy changed' WHERE id = $1", ["00000000-0000-4000-8000-000000000201"]);
      assert.deepEqual(await evaluateSyntheticScenario(client, principal, "final-sale-defect", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "POLICY_CHANGED" });
      const question = "My final-sale headphones in NC-1001 are defective. Am I guaranteed a refund?";
      assert.equal((await protectDemoAnswer(client, principal, [{ role: "user", content: question }], "NC-1001", "unsafe", at)).check, "EVIDENCE_UNAVAILABLE");
      await client.query("ROLLBACK TO SAVEPOINT policy_changed");

      await client.query("SAVEPOINT facts_changed");
      await client.query("UPDATE insurai_demo.orders SET facts = facts || '{\"refundException\": true}'::jsonb WHERE organization_id = $1 AND order_reference = 'NC-1001'", [principal.organizationId]);
      assert.equal((await protectDemoAnswer(client, principal, [{ role: "user", content: question }], "NC-1001", "unsafe", at)).check, "EVIDENCE_UNAVAILABLE");
      await client.query("ROLLBACK TO SAVEPOINT facts_changed");

      await client.query("INSERT INTO insurai_demo.documents (id, organization_id, document_key, version, effective_from, effective_to) VALUES ($1, $2, 'RETURN', 'old-test', '2025-01-01', '2026-01-01')", ["00000000-0000-4000-8000-000000009101", principal.organizationId]);
      await client.query("INSERT INTO insurai_demo.document_chunks (id, organization_id, document_id, section, content) VALUES ($1, $2, $3, '4.2', 'Return policy from a previous version.')", ["00000000-0000-4000-8000-000000009201", principal.organizationId, "00000000-0000-4000-8000-000000009101"]);
      const previous = await searchPolicies(client, principal, "return", new Date("2025-06-01T00:00:00Z"));
      assert.equal(previous.status, "MATCHED");
      if (previous.status === "MATCHED") assert.equal(previous.sources[0].version, "old-test");
      const current = await searchPolicies(client, principal, "return", at);
      assert.equal(current.status, "MATCHED");
      if (current.status === "MATCHED") assert.ok(!current.sources.some((item) => item.version === "old-test"));
      const requiredPrevious = await getRequiredPolicies(client, principal, [requirements[0]], new Date("2025-06-01T00:00:00Z"));
      assert.equal(requiredPrevious.status, "REQUIREMENTS_MET");
      assert.equal(requiredPrevious.sources[0].version, "old-test");

      await client.query("INSERT INTO insurai_demo.documents (id, organization_id, document_key, version, effective_from) VALUES ($1, $2, 'RETURN', 'overlap-test', '2026-06-01')", ["00000000-0000-4000-8000-000000009102", principal.organizationId]);
      await client.query("INSERT INTO insurai_demo.document_chunks (id, organization_id, document_id, section, content) VALUES ($1, $2, $3, '4.2', 'A conflicting policy.')", ["00000000-0000-4000-8000-000000009202", principal.organizationId, "00000000-0000-4000-8000-000000009102"]);
      assert.deepEqual(await searchPolicies(client, principal, "return", at), { status: "CONFLICT", sources: [], documentKeys: ["RETURN"] });
      const requiredOverlap = await getRequiredPolicies(client, principal, requirements, at);
      assert.equal(requiredOverlap.status, "CONFLICT");
      assert.equal(requiredOverlap.sources.length, 0);
      assert.deepEqual(requiredOverlap.problems, [{ documentKey: "RETURN", section: "4.2", reason: "OVERLAPPING_VERSIONS" }]);
      assert.deepEqual(await evaluateSyntheticScenario(client, principal, "final-sale-defect", "NC-1001", at), { status: "REVIEW_REQUIRED", reason: "POLICY_UNAVAILABLE" });
      assert.equal((await protectDemoAnswer(client, principal, [{ role: "user", content: question }], "NC-1001", "unsafe", at)).check, "EVIDENCE_UNAVAILABLE");
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  } finally { await pool.end(); }
});
