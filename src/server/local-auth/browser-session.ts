import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { LocalOperator } from "./operator";

/**
 * In-memory local demo sessions; not a login endpoint or a production auth system.
 * Only trusted server-side code may issue/revoke sessions. Provisioning, a loopback
 * listener, request rate limits and process isolation are still required. A restart
 * invalidates all sessions. Never put the operator credential in browser code.
 */
export type BrowserSessionSecrets = { session: string; csrf: string };
type Session = { csrfDigest: Buffer; expiresAt: number; principal: LocalOperator };
const secretPattern = /^[A-Za-z0-9_-]{43}$/;
const digest = (value: string) => createHash("sha256").update(value).digest();
const randomSecret = () => randomBytes(32).toString("base64url");
const copyPrincipal = (principal: LocalOperator): LocalOperator => ({ organizationId: principal.organizationId, agentId: principal.agentId, scope: { kind: "operator" } });

export class LocalBrowserSessions {
  private readonly sessions = new Map<string, Session>();
  constructor(private readonly now: () => number = Date.now, private readonly ttlMs = 30 * 60_000, private readonly maxSessions = 8, private readonly env: Record<string, string | undefined> = process.env) {
    if (!Number.isSafeInteger(ttlMs) || ttlMs < 1_000 || ttlMs > 60 * 60_000 || !Number.isSafeInteger(maxSessions) || maxSessions < 1 || maxSessions > 32) throw new Error("Invalid session settings");
  }

  /** Called only after separate server-side operator authentication. */
  issue(principal: LocalOperator): BrowserSessionSecrets {
    if (!this.enabled()) { this.sessions.clear(); throw new Error("Local demo disabled"); }
    const time = this.time();
    this.removeExpired(time);
    if (!principal || principal.scope?.kind !== "operator" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(principal.organizationId) || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(principal.agentId)) throw new Error("Invalid operator");
    if (this.sessions.size >= this.maxSessions) throw new Error("Session capacity reached");
    const session = randomSecret();
    const csrf = randomSecret();
    this.sessions.set(digest(session).toString("hex"), { csrfDigest: digest(csrf), expiresAt: time + this.ttlMs, principal: copyPrincipal(principal) });
    return { session, csrf };
  }

  verify(session: unknown, csrf: unknown): LocalOperator | null {
    if (!this.enabled()) { this.sessions.clear(); return null; }
    if (typeof session !== "string" || !secretPattern.test(session) || typeof csrf !== "string" || !secretPattern.test(csrf)) return null;
    const time = this.time();
    this.removeExpired(time);
    const entry = this.sessions.get(digest(session).toString("hex"));
    if (!entry || !timingSafeEqual(entry.csrfDigest, digest(csrf))) return null;
    return copyPrincipal(entry.principal);
  }

  revoke(session: unknown): void {
    if (typeof session === "string" && secretPattern.test(session)) this.sessions.delete(digest(session).toString("hex"));
  }

  private time(): number {
    const time = this.now();
    if (!Number.isSafeInteger(time) || time < 0 || time > Number.MAX_SAFE_INTEGER - this.ttlMs) throw new Error("Invalid session clock");
    return time;
  }

  private enabled(): boolean {
    return this.env.NODE_ENV === "development" && this.env.INSURAI_LOCAL_DEMO_ENABLED === "1";
  }

  private removeExpired(time: number): void {
    for (const [key, entry] of this.sessions) if (time >= entry.expiresAt) this.sessions.delete(key);
  }
}

/** Only set by a trusted bootstrap, over the explicitly loopback-only HTTP listener. */
export function localSessionCookie(session: string): string {
  if (!secretPattern.test(session)) throw new Error("Invalid session");
  return `insurai_demo_session=${session}; Path=/; HttpOnly; SameSite=Strict`;
}
