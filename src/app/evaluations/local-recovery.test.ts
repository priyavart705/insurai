import assert from "node:assert/strict";
import test from "node:test";
import type { LocalBenchmark } from "../../lib/insurai-client/local-benchmark";
import { benchmarkRecoveryKey, readRecovery, releaseRecovery, requireRecovery, reserveRecovery, restoreRecovery, withRecovery } from "./local-recovery";

const id = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
function storage() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } };
}
function result(states: ("COMPLETED" | "PENDING" | "NOT_STARTED")[]): LocalBenchmark {
  return {
    runId: id, version: "test", origin: "BENCHMARK", scenario: "test", warning: "synthetic",
    counts: { expectedArms: 3, completed: 0, successes: 0, errors: 0, pending: 0, notStarted: 0 },
    arms: ["BASIC_OFF", "RAG_MONITOR", "RAG_ENFORCE"].map((mode, i) => states[i] === "COMPLETED" ? { mode, state: "COMPLETED", status: "SUCCESS", startedAt: "test", model: "test", providerMs: 1, elapsedMs: 1, exactMatch: false, review: "UNKNOWN", fixedAnswer: null } : states[i] === "PENDING" ? { mode, state: "PENDING", startedAt: "test" } : { mode, state: "NOT_STARTED" }),
  };
}

test("persist before a run and recover without overwriting an unresolved ID", () => {
  const store = storage();
  assert.equal(readRecovery(store), null);
  reserveRecovery(store, id);
  assert.equal(readRecovery(store), id);
  assert.throws(() => reserveRecovery(store, other));
  assert.equal(readRecovery(store), id);
  assert.equal(releaseRecovery(store, id, result(["COMPLETED", "PENDING", "NOT_STARTED"])), false);
  assert.equal(releaseRecovery(store, id, result(["NOT_STARTED", "NOT_STARTED", "NOT_STARTED"])), false);
  assert.equal(readRecovery(store), id);
});

test("only all three successful arms for the same run release the marker", () => {
  const store = storage(); reserveRecovery(store, id);
  const complete = result(["COMPLETED", "COMPLETED", "COMPLETED"]);
  assert.equal(releaseRecovery(store, id, { ...complete, runId: other }), false);
  assert.equal(releaseRecovery(store, id, { ...complete, arms: [complete.arms[0], complete.arms[0], complete.arms[2]] }), false);
  assert.equal(releaseRecovery(store, id, { ...complete, arms: [{ mode: "BASIC_OFF", state: "COMPLETED", status: "ERROR", startedAt: "test", model: "test", providerMs: 1, elapsedMs: 1, error: "TIMEOUT" }, complete.arms[1], complete.arms[2]] }), false);
  assert.equal(readRecovery(store), id);
  assert.equal(releaseRecovery(store, id, complete), true);
  assert.equal(readRecovery(store), null);
  reserveRecovery(store, other);
  assert.equal(readRecovery(store), other);
});

test("storage failures and corrupt records fail closed", () => {
  const store = storage(); store.setItem(benchmarkRecoveryKey, "invalid");
  assert.throws(() => readRecovery(store));
  assert.throws(() => reserveRecovery(store, id));
  assert.equal(store.getItem(benchmarkRecoveryKey), "invalid");
  assert.throws(() => reserveRecovery({ ...storage(), setItem: () => { throw new Error("unavailable"); } }, id));
  assert.throws(() => reserveRecovery({ ...storage(), setItem: () => {} }, id));
});

test("guarded benchmark operations check the marker before and after success or failure", async () => {
  for (const scenario of ["unchanged", "missing-before", "changed-before", "missing-during", "changed-during", "failed", "failed-and-changed"] as const) {
    const store = storage();
    if (scenario !== "missing-before") reserveRecovery(store, scenario === "changed-before" ? other : id);
    let calls = 0;
    const operation = async () => {
      calls++;
      if (scenario === "missing-during") store.removeItem(benchmarkRecoveryKey);
      if (scenario === "changed-during" || scenario === "failed-and-changed") store.setItem(benchmarkRecoveryKey, other);
      if (scenario === "failed" || scenario === "failed-and-changed") throw new Error("operation failed");
      return "done";
    };
    if (scenario === "unchanged") assert.equal(await withRecovery(store, id, operation), "done");
    else await assert.rejects(withRecovery(store, id, operation), scenario === "failed" ? /operation failed/ : /Benchmark recovery/);
    assert.equal(calls, scenario === "missing-before" || scenario === "changed-before" ? 0 : 1, scenario);
    assert.equal(readRecovery(store), scenario === "missing-before" || scenario === "missing-during" ? null : scenario === "changed-before" || scenario === "changed-during" || scenario === "failed-and-changed" ? other : id, scenario);
  }
});

test("release does not remove changed or absent markers and failed deletes remain guarded", () => {
  const store = storage();
  const complete = result(["COMPLETED", "COMPLETED", "COMPLETED"]);
  assert.throws(() => requireRecovery(store, id));
  assert.throws(() => releaseRecovery(store, id, complete));
  reserveRecovery(store, other);
  assert.throws(() => releaseRecovery(store, id, complete));
  assert.equal(readRecovery(store), other);
  store.setItem(benchmarkRecoveryKey, id);
  assert.throws(() => releaseRecovery({ ...store, removeItem: () => {} }, id, complete));
  assert.equal(readRecovery(store), id);
  assert.throws(() => releaseRecovery({ ...store, removeItem: () => { throw new Error("private storage error"); } }, id, complete), (error: unknown) => error instanceof Error && error.message === "Benchmark recovery is unavailable.");
  assert.equal(readRecovery(store), id);
  assert.throws(() => requireRecovery({ ...store, getItem: () => { throw new Error("private storage error"); } }, id), (error: unknown) => error instanceof Error && error.message === "Benchmark recovery is unavailable.");
  assert.throws(() => releaseRecovery({ ...store, removeItem: (key) => { store.removeItem(key); throw new Error("private storage error"); } }, id, complete), (error: unknown) => error instanceof Error && error.message === "Benchmark recovery is unavailable.");
  assert.equal(readRecovery(store), null); // The UI must remain blocked despite ambiguous removal.
});

test("restore a privately saved ID in a new tab without replacing the old tab or contacting a service", () => {
  const first = storage(), second = storage();
  reserveRecovery(first, id);
  assert.equal(restoreRecovery(second, `  ${id}\n`), id);
  assert.equal(readRecovery(first), id);
  assert.equal(readRecovery(second), id);
  assert.throws(() => restoreRecovery(second, other));
  assert.equal(readRecovery(second), id);
  assert.equal(releaseRecovery(second, id, result(["NOT_STARTED", "NOT_STARTED", "NOT_STARTED"])), false);
  assert.equal(readRecovery(second), id);
  assert.equal(releaseRecovery(second, id, result(["COMPLETED", "COMPLETED", "COMPLETED"])), true);
  assert.equal(readRecovery(second), null);
  assert.equal(readRecovery(first), id);
});

test("restore rejects malformed IDs and invalid or failed storage without deleting a marker", () => {
  const store = storage();
  for (const input of ["", "not-a-uuid", "11111111-1111-1111-8111-111111111111", `${id} extra`, "x".repeat(65)]) assert.throws(() => restoreRecovery(store, input));
  assert.equal(readRecovery(store), null);
  reserveRecovery(store, other);
  assert.throws(() => restoreRecovery(store, id));
  assert.equal(readRecovery(store), other);
  store.setItem(benchmarkRecoveryKey, "corrupt");
  assert.throws(() => restoreRecovery(store, id));
  assert.equal(store.getItem(benchmarkRecoveryKey), "corrupt");
  assert.throws(() => restoreRecovery({ ...storage(), getItem: () => { throw new Error("unavailable"); } }, id));
  assert.throws(() => restoreRecovery({ ...storage(), setItem: () => {} }, id));
});
