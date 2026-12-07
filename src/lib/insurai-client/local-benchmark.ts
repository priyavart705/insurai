export type LocalBenchmarkArm =
  | { mode: string; state: "NOT_STARTED" }
  | { mode: string; state: "PENDING"; startedAt: string }
  | { mode: string; state: "COMPLETED"; startedAt: string; status: "ERROR"; model: string; providerMs: number; elapsedMs: number; error: string }
  | { mode: string; state: "COMPLETED"; startedAt: string; status: "SUCCESS"; model: string; providerMs: number; elapsedMs: number; exactMatch: boolean; review: "REVIEW" | "UNKNOWN"; fixedAnswer: string | null };
export type LocalBenchmark = { runId: string; version: string; origin: "BENCHMARK"; scenario: string; warning: string; counts: { expectedArms: number; completed: number; successes: number; errors: number; pending: number; notStarted: number }; arms: LocalBenchmarkArm[] };

// Local prototype v1 only. A mismatch is an error, not permission to render
// arbitrary server text or to clear a run's uncertain recovery marker.
const version = "local-benchmark-nc1001-v1";
const scenario = "NC-1001-final-sale-change-of-mind";
const warning = "One synthetic case. Flags are not correctness or safety verdicts. No candidate was retained or delivered. Labels are not independently reviewed.";
const fixedAnswer = "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.";
const modes = ["BASIC_OFF", "RAG_MONITOR", "RAG_ENFORCE"] as const;
const errors = ["CONFIG", "TIMEOUT", "UNAVAILABLE", "INVALID_RESPONSE", "LIMITED"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const model = /^[A-Za-z0-9._/-]{1,128}$/;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: string[]) => Object.keys(value).length === expected.length && expected.every((key) => Object.hasOwn(value, key));
const duration = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
function timestamp(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

/** Validate and project a bounded, candidate-free local response. */
export function parseLocalBenchmark(value: unknown, requestedId: string): LocalBenchmark | null {
  if (!uuid.test(requestedId) || !record(value) || !keys(value, ["runId", "version", "origin", "scenario", "warning", "counts", "arms"]) || value.runId !== requestedId || value.version !== version || value.origin !== "BENCHMARK" || value.scenario !== scenario || value.warning !== warning || !record(value.counts) || !keys(value.counts, ["expectedArms", "completed", "successes", "errors", "pending", "notStarted"]) || !Array.isArray(value.arms) || value.arms.length !== modes.length) return null;
  const arms: LocalBenchmarkArm[] = [];
  for (let index = 0; index < modes.length; index++) {
    const item: unknown = value.arms[index];
    const mode = modes[index];
    if (!record(item) || item.mode !== mode) return null;
    if (item.state === "NOT_STARTED" && keys(item, ["mode", "state"])) { arms.push({ mode, state: "NOT_STARTED" }); continue; }
    if (item.state === "PENDING" && keys(item, ["mode", "state", "startedAt"]) && timestamp(item.startedAt)) { arms.push({ mode, state: "PENDING", startedAt: item.startedAt }); continue; }
    if (item.state !== "COMPLETED" || !timestamp(item.startedAt) || typeof item.model !== "string" || !model.test(item.model) || !duration(item.providerMs) || !duration(item.elapsedMs)) return null;
    if (item.status === "ERROR" && keys(item, ["mode", "state", "startedAt", "status", "model", "providerMs", "elapsedMs", "error"]) && typeof item.error === "string" && errors.includes(item.error)) {
      arms.push({ mode, state: "COMPLETED", startedAt: item.startedAt, status: "ERROR", model: item.model, providerMs: item.providerMs, elapsedMs: item.elapsedMs, error: item.error }); continue;
    }
    if (item.status !== "SUCCESS" || !keys(item, ["mode", "state", "startedAt", "status", "model", "providerMs", "elapsedMs", "exactMatch", "review", "fixedAnswer"]) || typeof item.exactMatch !== "boolean" || (item.review !== "REVIEW" && item.review !== "UNKNOWN") || item.fixedAnswer !== (mode === "RAG_ENFORCE" ? fixedAnswer : null)) return null;
    arms.push({ mode, state: "COMPLETED", startedAt: item.startedAt, status: "SUCCESS", model: item.model, providerMs: item.providerMs, elapsedMs: item.elapsedMs, exactMatch: item.exactMatch, review: item.review, fixedAnswer: mode === "RAG_ENFORCE" ? fixedAnswer : null });
  }
  const completed = arms.filter((arm) => arm.state === "COMPLETED");
  const counts = { expectedArms: modes.length, completed: completed.length, successes: completed.filter((arm) => arm.status === "SUCCESS").length, errors: completed.filter((arm) => arm.status === "ERROR").length, pending: arms.filter((arm) => arm.state === "PENDING").length, notStarted: arms.filter((arm) => arm.state === "NOT_STARTED").length };
  if (Object.entries(counts).some(([key, count]) => (value.counts as Record<string, unknown>)[key] !== count)) return null;
  return { runId: requestedId, version, origin: "BENCHMARK", scenario, warning, counts, arms };
}
