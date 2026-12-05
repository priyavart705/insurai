import type { ClaimResponse, CreateClaimRequest } from "@/contracts/insurance";
import type { EvaluationRunRequest, EvaluationRunResponse } from "@/contracts/evaluation";
import type { DashboardResponse, IncidentDetail, IncidentListResponse, InteractionRequest, InteractionResponse, Origin } from "@/contracts/interaction";

const base = "/api/insurai";
const TIMEOUT_MS = 45000;

export class ClientError extends Error {
  constructor(message: string, public readonly code: string, public readonly retryable = false) {
    super(message);
    this.name = "ClientError";
  }
}

export function requestKey(): string {
  if (!globalThis.crypto?.randomUUID) throw new ClientError("A secure browser context is required to create a request key.", "INSECURE_CONTEXT");
  return crypto.randomUUID();
}

type Options = { signal?: AbortSignal; key?: string };

async function request<T>(path: string, body?: unknown, options: Options = {}): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener("abort", cancel, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, TIMEOUT_MS);
  try {
    const response = await fetch(`${base}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? { accept: "application/json" } : {
        accept: "application/json", "content-type": "application/json", "Idempotency-Key": options.key ?? requestKey(),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
      cache: "no-store",
    });
    const json = response.headers.get("content-type")?.includes("application/json")
      ? await response.json().catch(() => null) : null;
    if (!response.ok) {
      const error = json?.error;
      throw new ClientError(typeof error?.message === "string" ? error.message : `Service unavailable (${response.status}). The backend may not be connected yet.`, typeof error?.code === "string" ? error.code : "HTTP_ERROR", Boolean(error?.retryable));
    }
    if (!json || typeof json !== "object") throw new ClientError("The server returned an invalid response.", "INVALID_RESPONSE");
    return json as T;
  } catch (error) {
    if (error instanceof ClientError) throw error;
    if (timedOut) throw new ClientError("The request timed out. The server may still be processing it; retry with the same request key.", "TIMEOUT", true);
    if (controller.signal.aborted) throw new ClientError("Request cancelled.", "CANCELLED");
    throw new ClientError("Could not reach the service. Check the connection and try again.", "NETWORK_ERROR", true);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", cancel);
  }
}

export const api = {
  async interact(input: InteractionRequest, options?: Options) {
    const response = await request<InteractionResponse>(input.channel === "SEARCH" ? "/search" : "/chat", input, options);
    const valid = typeof response.response === "string" && response.response.trim().length > 0 &&
      typeof response.traceId === "string" && typeof response.sessionId === "string" && response.channel === input.channel &&
      (response.candidateResponse === undefined || typeof response.candidateResponse === "string") &&
      (response.incidentId === undefined || typeof response.incidentId === "string") &&
      ["ALLOW", "CORRECT", "BLOCK", "ESCALATE"].includes(response.decision) &&
      ["LIVE", "FAULT_INJECTION", "SEEDED_HISTORICAL", "BENCHMARK"].includes(response.origin) &&
      ["NOT_DELIVERED", "APPROVED", "DELIVERED", "UNKNOWN"].includes(response.deliveryStatus) &&
      Array.isArray(response.sources) && Array.isArray(response.violations) &&
      response.sources.every((source) => source && typeof source.id === "string" && typeof source.documentId === "string" && typeof source.version === "string" && typeof source.section === "string" && typeof source.excerpt === "string" && typeof source.effectiveAt === "string") &&
      response.violations.every((violation) => violation && typeof violation.type === "string" && typeof violation.severity === "string" && typeof violation.reason === "string" && typeof violation.claim === "string" && Array.isArray(violation.sourceIds) && violation.sourceIds.every((id) => typeof id === "string")) &&
      typeof response.model === "string" && typeof response.latencyMs === "number" && Number.isFinite(response.latencyMs) &&
      (response.potentialExposurePaise === null || (Number.isSafeInteger(response.potentialExposurePaise) && response.potentialExposurePaise >= 0)) &&
      (response.actualLossPaise === null || (Number.isSafeInteger(response.actualLossPaise) && response.actualLossPaise >= 0));
    if (!valid || (input.channel === "VOICE" && response.candidateResponse !== undefined)) {
      throw new ClientError("The service returned an incompatible interaction response. Nothing was played or substituted.", "INVALID_RESPONSE");
    }
    return response;
  },
  dashboard(origins: Origin[], options?: Options) {
    const query = new URLSearchParams();
    origins.forEach((origin) => query.append("origin", origin));
    return request<DashboardResponse>(`/dashboard?${query}`, undefined, options);
  },
  incidents(origins: Origin[], options?: Options & { cursor?: string }) {
    const query = new URLSearchParams();
    origins.forEach((origin) => query.append("origin", origin));
    if (options?.cursor) query.set("cursor", options.cursor);
    return request<IncidentListResponse>(`/incidents?${query}`, undefined, options);
  },
  incident(id: string, options?: Options) { return request<IncidentDetail>(`/incidents/${encodeURIComponent(id)}`, undefined, options); },
  createClaim(input: CreateClaimRequest, options?: Options) { return request<ClaimResponse>("/claims", input, options); },
  assessClaim(id: string, options?: Options) { return request<ClaimResponse>(`/claims/${encodeURIComponent(id)}/assess`, {}, options); },
  runEvaluation(input: EvaluationRunRequest, options?: Options) { return request<EvaluationRunResponse>("/evaluations/run", input, options); },
  evaluation(id: string, options?: Options) { return request<EvaluationRunResponse>(`/evaluations/${encodeURIComponent(id)}`, undefined, options); },
};

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function money(paise: number | null | undefined): string {
  return paise == null ? "Unknown" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
}
