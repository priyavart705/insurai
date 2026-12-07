import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { ProviderError, type ProviderMessage } from "../llm/provider";
import { readLocalBenchmark, runLocalBenchmark } from "./local-benchmark";

const url = process.env.INSURAI_TRACE_TEST_DATABASE_URL;
const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const config = { baseUrl: "https://provider.example/v1", apiKey: "PRIVATE_KEY", model: "synthetic-test-model" };

test("persisted paired modes, safe summaries, replay, isolation and provider failures", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url), host = target.searchParams.get("host") ?? target.hostname;
  if (!target.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(target.protocol) || !(host.startsWith("/") && !host.startsWith("//")) && !["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("Requires disposable local *_test database");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  try {
    const run = randomUUID(), prompts: ProviderMessage[][] = [];
    const generate = async (prompt: ProviderMessage[], actualConfig: typeof config) => {
      assert.deepEqual(actualConfig, { ...config, timeoutMs: 10_000 }); prompts.push(prompt);
      return { content: "PRIVATE_CANDIDATE_MARKER: no refund is guaranteed", model: config.model, latencyMs: 10, usage: { promptTokens: null, completionTokens: null } };
    };
    const result = await runLocalBenchmark(pool, principal, config, run, generate);
    assert.deepEqual(result.rows.map((r) => r.state), ["COMPLETED", "COMPLETED", "COMPLETED"]);
    assert.equal(prompts.length, 3);
    assert.deepEqual(prompts[1], prompts[2]);
    assert.ok(!prompts[0][1].content.includes("policies"));
    assert.equal(JSON.parse(prompts[1][1].content).question, prompts[0][1].content);
    const read = await readLocalBenchmark(pool, principal, run);
    assert.deepEqual(read.arms.map((r) => r.state), ["COMPLETED", "COMPLETED", "COMPLETED"]);
    assert.deepEqual(read.counts, { expectedArms: 3, completed: 3, successes: 3, errors: 0, pending: 0, notStarted: 0 });
    assert.ok(read.arms.every((r) => r.state === "COMPLETED" && r.status === "SUCCESS" && r.review === "REVIEW"));
    assert.match(read.arms[2].state === "COMPLETED" && read.arms[2].status === "SUCCESS" ? read.arms[2].fixedAnswer ?? "" : "", /not eligible/);
    assert.doesNotMatch(JSON.stringify(read), /PRIVATE_CANDIDATE_MARKER|PRIVATE_KEY|provider\.example/);
    const stored = await pool.query("SELECT i.candidate_response, i.origin, i.delivery_status FROM insurai_demo.interaction_requests r JOIN insurai_demo.interactions i ON i.id=r.interaction_id WHERE r.organization_id=$1 AND r.agent_id=$2 AND r.idempotency_key LIKE $3", [principal.organizationId, principal.agentId, `benchmark-v1.${run}.%`]);
    assert.equal(stored.rowCount, 3);
    assert.ok(stored.rows.every((r) => r.candidate_response === "[benchmark candidate not retained]" && r.origin === "BENCHMARK" && r.delivery_status === "NOT_DELIVERED"));
    await runLocalBenchmark(pool, principal, config, run, generate);
    assert.equal(prompts.length, 3, "same run ID never invokes a provider twice");
    const changed = await runLocalBenchmark(pool, principal, { ...config, model: "different-model" }, run, generate);
    assert.deepEqual(changed.rows, [{ mode: "BASIC_OFF", state: "CONFLICT" }]);
    assert.equal(prompts.length, 3);
    assert.ok((await readLocalBenchmark(pool, { ...principal, agentId: randomUUID() }, run)).arms.every((r) => r.state === "NOT_STARTED"));

    const failureRun = randomUUID();
    let calls = 0;
    await runLocalBenchmark(pool, principal, config, failureRun, async () => {
      calls++;
      if (calls === 1) throw new ProviderError("TIMEOUT", true);
      return { content: "PRIVATE_ERROR_TEST", model: "wrong-model", latencyMs: 0, usage: { promptTokens: null, completionTokens: null } };
    });
    const failures = await readLocalBenchmark(pool, principal, failureRun);
    assert.equal(calls, 3);
    assert.deepEqual(failures.counts, { expectedArms: 3, completed: 3, successes: 0, errors: 3, pending: 0, notStarted: 0 });
    assert.deepEqual(failures.arms.map((r) => r.state === "COMPLETED" && r.status === "ERROR" ? r.error : null), ["TIMEOUT", "INVALID_RESPONSE", "INVALID_RESPONSE"]);
    assert.doesNotMatch(JSON.stringify(failures), /PRIVATE_ERROR_TEST/);

    const outageRun = randomUUID();
    let connections = 0, outageCalls = 0;
    const brokenPool = { query: pool.query.bind(pool), connect: async () => { if (++connections === 2) throw new Error("private audit failure"); return pool.connect(); } } as unknown as Pool;
    const outage = await runLocalBenchmark(brokenPool, principal, config, outageRun, async () => { outageCalls++; return { content: "PRIVATE_OUTAGE_CANDIDATE", model: config.model, latencyMs: 0, usage: { promptTokens: null, completionTokens: null } }; });
    assert.deepEqual(outage.rows, [{ mode: "BASIC_OFF", state: "PENDING" }]);
    assert.equal(outageCalls, 1);

    const ambiguousRun = randomUUID();
    let ambiguousConnections = 0, ambiguousCalls = 0;
    const ambiguousPool = { query: pool.query.bind(pool), connect: async () => {
      const actual = await pool.connect();
      if (++ambiguousConnections !== 2) return actual;
      return new Proxy(actual, { get(target, property) {
        if (property === "query") return async (...args: Parameters<typeof target.query>) => {
          const value = await (target.query as (...items: unknown[]) => Promise<unknown>)(...args);
          if (args[0] === "COMMIT") throw new Error("ambiguous commit acknowledgement");
          return value;
        };
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      } });
    } } as unknown as Pool;
    const ambiguous = await runLocalBenchmark(ambiguousPool, principal, config, ambiguousRun, async () => { ambiguousCalls++; return { content: "PRIVATE_AMBIGUOUS_CANDIDATE", model: config.model, latencyMs: 0, usage: { promptTokens: null, completionTokens: null } }; });
    assert.deepEqual(ambiguous.rows, [{ mode: "BASIC_OFF", state: "PENDING" }]);
    assert.equal((await readLocalBenchmark(pool, principal, ambiguousRun)).arms[0].state, "COMPLETED");
    await runLocalBenchmark(pool, principal, config, ambiguousRun, async () => { ambiguousCalls++; throw new Error("unexpected retry"); });
    assert.equal(ambiguousCalls, 1);
    assert.equal((await readLocalBenchmark(pool, principal, outageRun)).arms[0].state, "PENDING");
    await runLocalBenchmark(pool, principal, config, outageRun, generate);
    assert.equal(outageCalls, 1);

    const limitedRun = randomUUID();
    const { DemoLimits } = await import("../local-auth/limits");
    let permittedCalls = 0;
    await runLocalBenchmark(pool, principal, config, limitedRun, async () => { permittedCalls++; return { content: "test response", model: config.model, latencyMs: 0, usage: { promptTokens: null, completionTokens: null } }; }, new DemoLimits(Date.now, 10, 1));
    const limited = await readLocalBenchmark(pool, principal, limitedRun);
    assert.equal(permittedCalls, 1);
    assert.deepEqual(limited.arms.map((r) => r.state === "COMPLETED" && r.status === "ERROR" ? r.error : "SUCCESS"), ["SUCCESS", "LIMITED", "LIMITED"]);

    const stalled = randomUUID();
    let unblock!: () => void, started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    const hold = new Promise<void>((resolve) => { unblock = resolve; });
    let stalledCalls = 0;
    const first = runLocalBenchmark(pool, principal, config, stalled, async () => { stalledCalls++; if (stalledCalls === 1) { started(); await hold; } return { content: "test candidate", model: config.model, latencyMs: 0, usage: { promptTokens: null, completionTokens: null } }; });
    await ready;
    const repeat = await runLocalBenchmark(pool, principal, config, stalled, generate);
    assert.deepEqual(repeat.rows, [{ mode: "BASIC_OFF", state: "PENDING" }]);
    assert.equal((await readLocalBenchmark(pool, principal, stalled)).arms[0].state, "PENDING");
    unblock(); await first;
    assert.equal(stalledCalls, 3);
  } finally { await pool.end(); }
});
