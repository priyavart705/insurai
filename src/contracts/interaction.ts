/** Design contracts only. No corresponding API is implemented yet.
 * UUIDs and UTC ISO-8601 strings are validated at runtime by the server.
 * All monetary values are integer INR paise; null means unknown.
 */
export type UUID = string;
export type IsoDateTime = string;
export type Paise = number;

export type Channel = "CHAT" | "SEARCH" | "VOICE";
export type GenerationMode = "BASIC" | "RAG";
export type ProtectionMode = "OFF" | "MONITOR" | "ENFORCE";
export type Decision = "ALLOW" | "CORRECT" | "BLOCK" | "ESCALATE";
export type Origin = "LIVE" | "FAULT_INJECTION" | "SEEDED_HISTORICAL" | "BENCHMARK";
export type DeliveryStatus = "NOT_DELIVERED" | "APPROVED" | "DELIVERED" | "UNKNOWN";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface InteractionRequest {
  sessionId?: UUID;
  channel: Channel;
  generationMode: GenerationMode;
  protectionMode: ProtectionMode;
  messages: { role: "user" | "assistant"; content: string }[];
  /** Human-readable synthetic order reference such as NC-1001, not a DB UUID. */
  orderId?: string;
  faultScenarioId?: string;
}

export interface Source {
  id: UUID;
  documentId: string;
  version: string;
  section: string;
  excerpt: string;
  effectiveAt: IsoDateTime;
}

export interface Violation {
  type: string;
  severity: Severity;
  claim: string;
  reason: string;
  sourceIds: UUID[];
  /** An uncalibrated model estimate, not a probability guarantee. */
  confidence?: number;
}

export interface InteractionResponse {
  traceId: UUID;
  sessionId: UUID;
  origin: Origin;
  channel: Channel;
  response: string;
  sources: Source[];
  decision: Decision;
  violations: Violation[];
  /** Only in an authorized operator response, never in a voice payload. */
  candidateResponse?: string;
  incidentId?: UUID;
  potentialExposurePaise: Paise | null;
  actualLossPaise: Paise | null;
  latencyMs: number;
  model: string;
  deliveryStatus: DeliveryStatus;
}

export interface ApiError {
  error: { code: string; message: string; traceId?: UUID; retryable: boolean };
}

export type IncidentStatus = "OPEN" | "INVESTIGATING" | "CLOSED";
export interface IncidentSummary {
  id: UUID;
  traceId: UUID;
  createdAt: IsoDateTime;
  channel: Channel;
  origin: Origin;
  decision: Decision;
  deliveryStatus: DeliveryStatus;
  status: IncidentStatus;
  orderId: string | null;
  potentialExposurePaise: Paise | null;
  actualLossPaise: Paise | null;
}

export interface IncidentDetail extends IncidentSummary {
  model: string;
  generationMode: GenerationMode;
  protectionMode: ProtectionMode;
  candidateResponse: string | null;
  approvedResponse: string | null;
  deliveredResponse: string | null;
  violations: Violation[];
  sources: Source[];
  /** Synthetic reliance and compensation evidence references; not proof by hash. */
  evidence: { id: UUID; kind: string; description: string; recordedAt: IsoDateTime }[];
}

export interface IncidentListResponse {
  incidents: IncidentSummary[];
  nextCursor: string | null;
}

export interface DashboardResponse {
  filters: { origins: Origin[]; channel: Channel | null };
  totalInteractions: number;
  totalIncidents: number;
  byChannel: Record<Channel, number>;
  byOrigin: Record<Origin, number>;
  byDecision: Record<Decision, number>;
  byDeliveryStatus: Record<DeliveryStatus, number>;
  /** Sum only known values and report how many values are unknown. */
  potentialExposurePaise: Paise;
  unknownExposureCount: number;
  actualLossPaise: Paise;
  unknownLossCount: number;
  recentIncidents: IncidentSummary[];
}

export type ReadinessStatus = "READY" | "NOT_READY" | "UNCHECKED";
export interface HealthResponse {
  status: ReadinessStatus;
  database: ReadinessStatus;
  provider: ReadinessStatus;
}
