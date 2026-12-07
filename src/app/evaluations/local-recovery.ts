import type { LocalBenchmark } from "@/lib/insurai-client/local-benchmark";

// A tab-local hint only, not a cross-tab lock or an operator resolution workflow.
export const benchmarkRecoveryKey = "insurai-demo-benchmark-run-v1";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const modes = ["BASIC_OFF", "RAG_MONITOR", "RAG_ENFORCE"];
type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

export class BenchmarkRecoveryError extends Error {
  constructor() { super("Benchmark recovery is unavailable."); this.name = "BenchmarkRecoveryError"; }
}

export function isBenchmarkId(value: string) { return uuid.test(value); }

/** Throws on unavailable/corrupt storage: never overwrite an unresolved ID. */
export function readRecovery(storage: Storage): string | null {
  const id = storage.getItem(benchmarkRecoveryKey);
  if (id !== null && !isBenchmarkId(id)) throw new Error("Benchmark recovery is unavailable.");
  return id;
}

/** A changed or missing marker is not permission to resolve the original run. */
export function requireRecovery(storage: Storage, id: string): void {
  try { if (isBenchmarkId(id) && readRecovery(storage) === id) return; } catch { /* Do not expose storage errors. */ }
  throw new BenchmarkRecoveryError();
}

/** Verify the original marker before and after an operation, including failures. */
export async function withRecovery<T>(storage: Storage, id: string, operation: () => Promise<T>): Promise<T> {
  requireRecovery(storage, id);
  try { return await operation(); }
  finally { requireRecovery(storage, id); }
}

/** Synchronously persist before calling the endpoint; never replace an old ID. */
export function reserveRecovery(storage: Storage, id: string) {
  if (!isBenchmarkId(id) || readRecovery(storage) !== null) throw new Error("A benchmark run needs investigation before another can start.");
  storage.setItem(benchmarkRecoveryKey, id);
  if (readRecovery(storage) !== id) throw new Error("Benchmark recovery is unavailable.");
}

/** Restore a privately saved run ID; storage only, never calls the service. */
export function restoreRecovery(storage: Storage, input: string): string {
  const id = input.trim();
  if (!isBenchmarkId(id)) throw new Error("Invalid benchmark run ID.");
  reserveRecovery(storage, id);
  return id;
}

/** Only three successful, matching saved arms can clear the tab-local marker. */
export function releaseRecovery(storage: Storage, id: string, result: LocalBenchmark): boolean {
  requireRecovery(storage, id);
  if (!result || result.runId !== id || result.origin !== "BENCHMARK" || !Array.isArray(result.arms) || result.arms.length !== modes.length || !modes.every((mode) => result.arms.filter((arm) => arm.mode === mode && arm.state === "COMPLETED" && arm.status === "SUCCESS").length === 1)) return false;
  try {
    storage.removeItem(benchmarkRecoveryKey);
    if (readRecovery(storage) === null) return true;
  } catch { /* Removal may have succeeded; keep the UI blocked. */ }
  throw new BenchmarkRecoveryError();
}
