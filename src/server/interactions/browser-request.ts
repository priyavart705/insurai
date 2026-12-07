import type { InteractionRequest } from "../../contracts/interaction";
import { authorizeLocalBrowserRequest, readBoundedJson, type LoopbackSocket } from "../local-auth/browser-boundary";
import { LocalBrowserSessions } from "../local-auth/browser-session";
import type { LocalOperator } from "../local-auth/operator";
import { validateInteraction } from "./validate";

/**
 * Internal gate only: not an HTTP handler, a provider pipeline or a trace writer.
 * The adapter must attest the real socket, restrict the listener to 127.0.0.1,
 * enforce connection/body deadlines and rate/cost limits, and return generic errors.
 * A caller must still persist an audited protected response before any delivery.
 */
export type BrowserRequestResult =
  | { ok: true; principal: LocalOperator; operation: "chat" | "search"; request: InteractionRequest; key: string; canonicalRequest: string }
  | { ok: false; reason: "DENIED" | "INVALID" };

export async function parseProtectedBrowserRequest(request: Request, socket: LoopbackSocket, sessions: LocalBrowserSessions, port: number): Promise<BrowserRequestResult> {
  try {
    const auth = authorizeLocalBrowserRequest(request, socket, sessions, port);
    if (!auth.ok) return { ok: false, reason: "DENIED" };
    const input = await readBoundedJson(request);
    const validated = validateInteraction(input, auth.operation, request.headers.get("idempotency-key"), { demoModes: false, faultInjection: true });
    if (!validated.ok || validated.request.generationMode !== "RAG" || validated.request.protectionMode !== "ENFORCE") return { ok: false, reason: "INVALID" };
    return { ok: true, principal: auth.principal, operation: auth.operation, request: validated.request, key: validated.key, canonicalRequest: validated.canonicalRequest };
  } catch {
    // Avoid leaking exception details or credential material.
    return { ok: false, reason: "INVALID" };
  }
}
