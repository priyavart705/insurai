import type { InteractionRequest } from "../../contracts/interaction";

/** Internal runtime boundary; caller must authenticate and cap raw HTTP body bytes first. */
export type ValidationResult =
  | { ok: true; request: InteractionRequest; key: string; canonicalRequest: string }
  | { ok: false; code: "INVALID_REQUEST" | "FORBIDDEN" };
type Permissions = { demoModes: boolean; faultInjection: boolean };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalid: ValidationResult = { ok: false, code: "INVALID_REQUEST" };
const forbidden: ValidationResult = { ok: false, code: "FORBIDDEN" };
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Strictly validate the current proposed interaction shape, not authentication.
 * Permission flags must come from verified server identity, never the request.
 * This is an internal prototype; exact limits need contract review.
 */
export function validateInteraction(input: unknown, operation: "chat" | "search", key: unknown, permissions: Permissions): ValidationResult {
  if (!isRecord(input) || !["chat", "search"].includes(operation) || typeof key !== "string" || !/^[A-Za-z0-9._~-]{1,128}$/.test(key)) return invalid;
  if (Object.keys(input).some((name) => !["sessionId", "channel", "generationMode", "protectionMode", "messages", "orderId", "faultScenarioId"].includes(name))) return invalid;
  const { sessionId, channel, generationMode, protectionMode, messages, orderId, faultScenarioId } = input;
  if (sessionId !== undefined && (typeof sessionId !== "string" || !uuid.test(sessionId))) return invalid;
  if (operation === "search" ? channel !== "SEARCH" || generationMode !== "RAG" : !["CHAT", "VOICE"].includes(channel as string)) return invalid;
  if (!["BASIC", "RAG"].includes(generationMode as string) || !["OFF", "MONITOR", "ENFORCE"].includes(protectionMode as string)) return invalid;
  if (orderId !== undefined && (typeof orderId !== "string" || !/^NC-[0-9]{4,12}$/.test(orderId))) return invalid;
  if (faultScenarioId !== undefined && faultScenarioId !== "final-sale-full-refund") return invalid;
  if (faultScenarioId !== undefined && (operation !== "chat" || channel !== "CHAT" || orderId !== "NC-1001")) return invalid;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 9 || messages.length % 2 !== 1) return invalid;
  let total = 0;
  const checked: InteractionRequest["messages"] = [];
  for (const [index, message] of messages.entries()) {
    if (!isRecord(message) || Object.keys(message).some((name) => name !== "role" && name !== "content") || message.role !== (index % 2 ? "assistant" : "user") || typeof message.content !== "string" || !message.content.trim() || message.content.length > 2000) return invalid;
    total += message.content.length;
    checked.push({ role: index % 2 ? "assistant" : "user", content: message.content });
  }
  if (total > 8000) return invalid;
  if (channel === "VOICE" && protectionMode !== "ENFORCE") return forbidden;
  if (protectionMode !== "ENFORCE" && permissions.demoModes !== true) return forbidden;
  if (faultScenarioId !== undefined && permissions.faultInjection !== true) return forbidden;
  const request: InteractionRequest = {
    ...(sessionId === undefined ? {} : { sessionId: (sessionId as string).toLowerCase() }),
    channel: channel as InteractionRequest["channel"], generationMode: generationMode as InteractionRequest["generationMode"], protectionMode: protectionMode as InteractionRequest["protectionMode"], messages: checked,
    ...(orderId === undefined ? {} : { orderId: orderId as string }),
    ...(faultScenarioId === undefined ? {} : { faultScenarioId: faultScenarioId as string }),
  };
  return { ok: true, request, key, canonicalRequest: JSON.stringify(request) };
}
