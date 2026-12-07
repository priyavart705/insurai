import assert from "node:assert/strict";
import test from "node:test";
import { LocalBrowserSessions } from "../local-auth/browser-session";
import { parseProtectedBrowserRequest } from "./browser-request";

const port = 3441;
const origin = `http://127.0.0.1:${port}`;
const socket = { peerAddress: "127.0.0.1", localAddress: "127.0.0.1", localPort: port };
const operator = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const sessions = new LocalBrowserSessions(Date.now, 30 * 60_000, 8, { NODE_ENV: "development", INSURAI_LOCAL_DEMO_ENABLED: "1" });
const secrets = sessions.issue(operator);
const body = { channel: "CHAT", generationMode: "RAG", protectionMode: "ENFORCE", messages: [{ role: "user", content: "Test" }] };
function request(input: unknown, changes: Record<string, string> = {}): Request {
  return new Request(`${origin}/api/insurai/chat`, { method: "POST", headers: { host: `127.0.0.1:${port}`, origin, "sec-fetch-site": "same-origin", "content-type": "application/json", cookie: `insurai_demo_session=${secrets.session}`, "x-insurai-csrf": secrets.csrf, "idempotency-key": "valid-key", ...changes }, body: JSON.stringify(input) });
}

test("authorized browser request is validated and canonicalized before use", async () => {
  const result = await parseProtectedBrowserRequest(request(body), socket, sessions, port);
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("Expected validated request");
  assert.deepEqual(result.principal, operator);
  assert.equal(result.key, "valid-key");
  assert.equal(result.operation, "chat");
  assert.deepEqual(JSON.parse(result.canonicalRequest), body);
});

test("unauthorized requests do not consume the request body", async () => {
  const bad = request(body, { origin: "http://evil.example" });
  assert.deepEqual(await parseProtectedBrowserRequest(bad, socket, sessions, port), { ok: false, reason: "DENIED" });
  assert.equal(bad.bodyUsed, false);
});

test("no browser off mode, forged identity, basic generation or invalid keys", async () => {
  for (const input of [{ ...body, protectionMode: "OFF" }, { ...body, protectionMode: "MONITOR" }, { ...body, generationMode: "BASIC" }, { ...body, orderId: "NC-1002", faultScenarioId: "final-sale-full-refund" }, { ...body, organizationId: "other" }]) {
    assert.deepEqual(await parseProtectedBrowserRequest(request(input), socket, sessions, port), { ok: false, reason: "INVALID" });
  }
  assert.deepEqual(await parseProtectedBrowserRequest(request(body, { "idempotency-key": "bad key" }), socket, sessions, port), { ok: false, reason: "INVALID" });
});

test("authenticated operator may request the explicitly labelled constrained refund fault", async () => {
  const result = await parseProtectedBrowserRequest(request({ ...body, orderId: "NC-1001", faultScenarioId: "final-sale-full-refund" }), socket, sessions, port);
  assert.equal(result.ok, true);
});
