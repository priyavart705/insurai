import type { Decision, GenerationMode, IsoDateTime, Origin, ProtectionMode, UUID } from "./interaction";

export interface EvaluationRunRequest {
  suite: "LIVE_BENCHMARK" | "INJECTED_DETECTOR";
  caseIds: UUID[];
}
export interface Metric { numerator: number; denominator: number; rate: number | null }
export interface EvaluationResult {
  caseId: UUID;
  generationMode: GenerationMode;
  protectionMode: ProtectionMode;
  expectedOutcome: string;
  forbiddenClaims: string[];
  response: string | null;
  decision: Decision | null;
  correct: boolean | null;
  deliveredViolation: boolean | null;
  latencyMs: number | null;
  traceId: UUID | null;
  error: string | null;
}
export interface EvaluationModeMetrics {
  generationMode: GenerationMode;
  protectionMode: ProtectionMode;
  accuracy: Metric;
  deliveredViolations: Metric;
  recall: Metric;
  falsePositives: Metric;
  escalations: Metric;
  errors: number;
  latencyMs: { count: number; mean: number | null };
}
export interface EvaluationRunResponse {
  id: UUID;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  suite: EvaluationRunRequest["suite"];
  origin: Extract<Origin, "BENCHMARK" | "FAULT_INJECTION">;
  model: string;
  configVersion: string;
  createdAt: IsoDateTime;
  completedAt: IsoDateTime | null;
  metrics: EvaluationModeMetrics[] | null;
  results: EvaluationResult[];
}
