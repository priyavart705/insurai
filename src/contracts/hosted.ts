import type { Source } from "./interaction";

/** Synthetic operator-only hosted demo; candidates are never approved answers. */
export type HostedRequest = {
  channel: "CHAT" | "SEARCH";
  mode: "BASIC" | "RAG" | "PROTECTED";
  question: string;
  orderId?: "NC-1001" | "NC-1002" | "NC-1003";
};
export type HostedResponse = {
  traceId: string;
  kind: "UNVERIFIED_CANDIDATE" | "FIXED_DEMO_ANSWER" | "SAFE_ESCALATION";
  text: string;
  sources: Source[];
  retrieval: "NOT_REQUESTED" | "MATCHED" | "NO_MATCH" | "INCOMPLETE" | "CONFLICT";
  model: string | null;
  latencyMs: number;
};
