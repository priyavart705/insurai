import { timingSafeEqual } from "node:crypto";

/**
 * Local development credential check only. This does not prove that a listener is
 * bound to loopback, apply rate limits, or create a browser session. Do not attach
 * it to a route until its caller enforces a loopback-only listener and request
 * limits. Never send this credential to browser code or expose it publicly.
 */
export type LocalOperator = { organizationId: string; agentId: string; scope: { kind: "operator" } };

const organizationId = "00000000-0000-4000-8000-000000000001";
const agentId = "00000000-0000-4000-8000-000000000002";
const tokenPattern = /^[a-f0-9]{64}$/;

export function authenticateLocalOperator(authorization: string | null, env: Record<string, string | undefined> = process.env): LocalOperator | null {
  // This mechanism is explicitly development-only and opt-in. It cannot enable
  // a production server, even if its other settings are accidentally present.
  if (env.NODE_ENV !== "development" || env.INSURAI_LOCAL_DEMO_ENABLED !== "1") return null;
  const expected = env.INSURAI_LOCAL_OPERATOR_TOKEN;
  if (typeof expected !== "string" || !tokenPattern.test(expected)) return null;
  const token = authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token || !timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(token, "hex"))) return null;
  return { organizationId, agentId, scope: { kind: "operator" } };
}
