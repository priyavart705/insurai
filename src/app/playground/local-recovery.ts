import type { InteractionRequest } from "@/contracts/interaction";
import { localExampleQuestions } from "@/lib/insurai-client/local-interaction";

// Also recognizes markers left by the former setup-page form. Same-tab hint, not a lock.
export const interactionRecoveryKey = "insurai-demo-request-v1";
type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;
type PendingRequest = { key: string; path: "/api/insurai/chat" | "/api/insurai/search"; body: InteractionRequest };
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const fields = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every((key) => allowed.includes(key));
const unavailable = () => new Error("Local request recovery is unavailable. Do not start another request; investigate or reload to recover the original key.");

/** Reject corrupt or unexpected data instead of silently dropping it. */
function parsePending(value: unknown): PendingRequest | null {
  if (!record(value) || !fields(value, ["key", "path", "body"]) || typeof value.key !== "string" || !/^[A-Za-z0-9._~-]{1,128}$/.test(value.key) || !record(value.body)) return null;
  const body = value.body;
  if (!fields(body, ["channel", "generationMode", "protectionMode", "messages", "orderId", "faultScenarioId"]) || (body.channel !== "CHAT" && body.channel !== "SEARCH") || value.path !== (body.channel === "CHAT" ? "/api/insurai/chat" : "/api/insurai/search") || body.generationMode !== "RAG" || body.protectionMode !== "ENFORCE" || !Array.isArray(body.messages) || body.messages.length !== 1 || !record(body.messages[0]) || !fields(body.messages[0], ["role", "content"]) || body.messages[0].role !== "user" || typeof body.messages[0].content !== "string" || typeof body.orderId !== "string") return null;
  const content = body.messages[0].content;
  if (!localExampleQuestions.some(([order, question]) => order === body.orderId && question === content)) return null;
  if (body.faultScenarioId !== undefined && (body.faultScenarioId !== "final-sale-full-refund" || body.channel !== "CHAT" || body.orderId !== localExampleQuestions[0][0] || content !== localExampleQuestions[0][1])) return null;
  return { key: value.key, path: value.path as PendingRequest["path"], body: { channel: body.channel, generationMode: "RAG", protectionMode: "ENFORCE", messages: [{ role: "user", content }], orderId: body.orderId, ...(body.faultScenarioId === undefined ? {} : { faultScenarioId: "final-sale-full-refund" }) } };
}

function equivalent(a: PendingRequest | null, b: PendingRequest) { return a !== null && JSON.stringify(a) === JSON.stringify(b); }

export function pendingRequest(key: string, body: InteractionRequest): PendingRequest {
  const item = parsePending({ key, path: body.channel === "SEARCH" ? "/api/insurai/search" : "/api/insurai/chat", body });
  if (!item) throw unavailable();
  return item;
}

export function readInteractionRecovery(storage: Storage): PendingRequest | null {
  try {
    const raw = storage.getItem(interactionRecoveryKey);
    if (raw === null) return null;
    const item = parsePending(JSON.parse(raw));
    if (item) return item;
  } catch { /* Invalid or unavailable storage is not equivalent to no marker. */ }
  throw unavailable();
}

/** Persist and read back before the request; never replace an existing marker. */
export function reserveInteractionRecovery(storage: Storage, item: PendingRequest): void {
  const checked = parsePending(item);
  if (!checked || readInteractionRecovery(storage) !== null) throw unavailable();
  try { storage.setItem(interactionRecoveryKey, JSON.stringify(checked)); } catch { throw unavailable(); }
  if (!equivalent(readInteractionRecovery(storage), checked)) throw unavailable();
}

/** Ensure a retry or status check still belongs to this saved request. */
export function requireInteractionRecovery(storage: Storage, item: PendingRequest): void {
  const checked = parsePending(item);
  if (!checked || !equivalent(readInteractionRecovery(storage), checked)) throw unavailable();
}

type RecoveryStatus = "NOT_FOUND" | "PENDING" | "CONFLICT" | "COMPLETED";

/** Verify the marker around the status read; cancellation never authorizes retry. */
export async function checkInteractionRecovery(
  storage: Storage,
  item: PendingRequest,
  check: () => Promise<{ status: RecoveryStatus }>,
  signal?: AbortSignal,
): Promise<RecoveryStatus> {
  requireInteractionRecovery(storage, item);
  if (signal?.aborted) throw new Error("Recovery check cancelled.");
  const { status } = await check();
  requireInteractionRecovery(storage, item);
  if (signal?.aborted) throw new Error("Recovery check cancelled.");
  return status;
}

/** A status read is not a lock: a later replay may still start a provider call. */
export async function replayCompletedRecovery(
  storage: Storage,
  item: PendingRequest,
  check: () => Promise<{ status: RecoveryStatus }>,
  replay: () => Promise<void>,
  signal?: AbortSignal,
): Promise<RecoveryStatus> {
  const status = await checkInteractionRecovery(storage, item, check, signal);
  if (status === "COMPLETED") await replay();
  return status;
}

/** Export only the already-reserved canonical request, never arbitrary storage text. */
export function exportInteractionRecovery(storage: Storage, item: PendingRequest): string {
  requireInteractionRecovery(storage, item);
  return JSON.stringify(pendingRequest(item.key, item.body));
}

/** Imported text is untrusted. Do not write to storage or contact the server here. */
export function parseInteractionRecoveryExport(text: string): PendingRequest | null {
  if (typeof text !== "string" || text.length > 8192) return null;
  try { return parsePending(JSON.parse(text)); } catch { return null; }
}

/** Call only after the local client validated the completed response. */
export function releaseInteractionRecovery(storage: Storage, item: PendingRequest): void {
  requireInteractionRecovery(storage, item);
  try { storage.removeItem(interactionRecoveryKey); } catch { throw unavailable(); }
  if (readInteractionRecovery(storage) !== null) throw unavailable();
}
