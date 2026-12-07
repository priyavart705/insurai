import type { LocalOperator } from "./operator";
import { LocalBrowserSessions } from "./browser-session";

/**
 * The caller must provide addresses from the actual accepted socket, never HTTP
 * headers. These checks do not bind a server or prove that an adapter is honest.
 * Do not use behind a proxy, Next route or other adapter unable to attest the
 * socket and listener. Bootstrap, rate limits and request deadlines are separate.
 */
export type LoopbackSocket = { peerAddress: string; localAddress: string; localPort: number };
type BoundaryResult = { ok: true; principal: LocalOperator; operation: "chat" | "search" } | { ok: false };
const denied: BoundaryResult = { ok: false };

function sessionCookie(header: string | null): string | null {
  if (!header || header.length > 4096) return null;
  const matches = header.split(";").map((part) => part.trim()).filter((part) => part.startsWith("insurai_demo_session="));
  if (matches.length !== 1) return null;
  return matches[0].slice("insurai_demo_session=".length);
}

/** Gate mutations before reading a body or invoking database/provider code. */
export function authorizeLocalBrowserRequest(request: Request, socket: LoopbackSocket, sessions: LocalBrowserSessions, configuredPort: number): BoundaryResult {
  const principal = authorizeLocalMutation(request, socket, sessions, configuredPort, ["/api/insurai/chat", "/api/insurai/search"]);
  if (!principal) return denied;
  const operation = new URL(request.url).pathname === "/api/insurai/chat" ? "chat" : "search";
  return { ok: true, principal, operation };
}

/** Exact-route loopback authorization for bounded local mutations. */
export function authorizeLocalMutation(request: Request, socket: LoopbackSocket, sessions: LocalBrowserSessions, configuredPort: number, paths: string[]): LocalOperator | null {
  if (!socket || socket.peerAddress !== "127.0.0.1" || socket.localAddress !== "127.0.0.1" || !Number.isInteger(configuredPort) || configuredPort < 1024 || configuredPort > 65535 || socket.localPort !== configuredPort) return null;
  const expectedOrigin = `http://127.0.0.1:${configuredPort}`;
  let url: URL;
  try { url = new URL(request.url); } catch { return null; }
  if (!paths.includes(url.pathname) || url.origin !== expectedOrigin || url.search || url.hash || request.method !== "POST") return null;
  const headers = request.headers;
  if ([...headers].some(([key, value]) => key.length > 128 || value.length > 4096)) return null;
  if (headers.get("host") !== `127.0.0.1:${configuredPort}` || headers.get("origin") !== expectedOrigin || headers.get("sec-fetch-site") !== "same-origin" || headers.get("content-type")?.toLowerCase() !== "application/json" || headers.has("authorization") || headers.has("content-encoding")) return null;
  for (const key of headers.keys()) if (key === "forwarded" || key === "x-real-ip" || key.startsWith("x-forwarded-") || key.startsWith("x-original-")) return null;
  return sessions.verify(sessionCookie(headers.get("cookie")), headers.get("x-insurai-csrf"));
}

/**
 * Cap bytes as they arrive, not just Content-Length. A transport-level body
 * deadline, connection limits and error response handling must be applied by the
 * caller; this is not safe against slow streams on its own. Call after auth.
 */
export async function readBoundedJson(request: Request, maxBytes = 32_000): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 64_000) throw new Error("Invalid body limit");
  const length = request.headers.get("content-length");
  if (length !== null && (!/^(0|[1-9][0-9]*)$/.test(length) || Number(length) > maxBytes)) throw new Error("Invalid body");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Invalid body");
  const parts: Uint8Array[] = [];
  let size = 0;
  let chunks = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > maxBytes || ++chunks > 1024) throw new Error("Invalid body");
      parts.push(part.value);
    }
    if (length !== null && size !== Number(length)) throw new Error("Invalid body");
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    // Don't reflect input, decoder details or stream errors to the client.
    void reader.cancel().catch(() => undefined);
    throw new Error("Invalid body");
  } finally {
    reader.releaseLock();
  }
}
