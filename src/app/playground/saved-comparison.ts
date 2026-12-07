import { isBenchmarkId } from "../evaluations/local-recovery";
import { api, ClientError } from "../../lib/insurai-client/api";

/** Read only: never start or resume a run, and never alter its recovery marker. */
export async function loadSavedComparison(runId: string, options?: { signal?: AbortSignal; key?: string }) {
  const id = runId.trim();
  if (!isBenchmarkId(id)) throw new ClientError("Enter a valid saved run UUID.", "INVALID_RUN_ID");
  return api.localBenchmarkRead(id, options);
}
