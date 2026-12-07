import assert from "node:assert/strict";
import test from "node:test";
import { authorizeLocalBrowserRequest, readBoundedJson, type LoopbackSocket } from "./browser-boundary";
import { LocalBrowserSessions, localSessionCookie } from "./browser-session";
import type { LocalOperator } from "./operator";

const operator: LocalOperator = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" } };
const port = 3441;
const socket: LoopbackSocket = { peerAddress: "127.0.0.1", localAddress: "127.0.0.1", localPort: port };
const origin = `http://127.0.0.1:${port}`;
const env = { NODE_ENV: "development", INSURAI_LOCAL_DEMO_ENABLED: "1" };
const createSessions = () => new LocalBrowserSessions(Date.now, 30 * 60_000, 8, env);

type RequestOptions = { url?: string; method?: string; headers?: Record<string, string | null>; body?: string };
function request(session: string, csrf: string, options: RequestOptions = {}): Request {
  const headers = new Headers({ host: `127.0.0.1:${port}`, origin, "sec-fetch-site": "same-origin", "content-type": "application/json", cookie: `insurai_demo_session=${session}`, "x-insurai-csrf": csrf });
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    if (value === null) headers.delete(key);
    else headers.set(key, value);
  }
  return new Request(options.url ?? `${origin}/api/insurai/chat`, { method: options.method ?? "POST", headers, body: options.method === "GET" ? undefined : options.body ?? "{}" });
}

test("only valid in-memory credentials authorize; expiry, revoke and capacity fail closed", () => {
  let now = 1000;
  const sessions = new LocalBrowserSessions(() => now, 1000, 1, env);
  const secrets = sessions.issue(operator);
  assert.notEqual(secrets.session, secrets.csrf);
  assert.match(localSessionCookie(secrets.session), /HttpOnly; SameSite=Strict/);
  assert.deepEqual(sessions.verify(secrets.session, secrets.csrf), operator);
  const principal = sessions.verify(secrets.session, secrets.csrf);
  if (!principal) throw new Error("Expected principal");
  principal.agentId = "mutated";
  assert.deepEqual(sessions.verify(secrets.session, secrets.csrf), operator);
  assert.equal(sessions.verify(secrets.session, "a".repeat(43)), null);
  assert.throws(() => sessions.issue(operator), /capacity/);
  now += 1000;
  assert.equal(sessions.verify(secrets.session, secrets.csrf), null);
  const replacement = sessions.issue(operator);
  sessions.revoke(replacement.session);
  assert.equal(sessions.verify(replacement.session, replacement.csrf), null);
  assert.throws(() => localSessionCookie("bad"));
});

test("requires loopback socket, exact origin, host, path, method, CSRF and cookie", () => {
  const sessions = createSessions();
  const { session, csrf } = sessions.issue(operator);
  assert.deepEqual(authorizeLocalBrowserRequest(request(session, csrf), socket, sessions, port), { ok: true, principal: operator, operation: "chat" });
  assert.equal(authorizeLocalBrowserRequest(request(session, csrf, { url: `${origin}/api/insurai/search` }), socket, sessions, port).ok, true);
  for (const badSocket of [{ ...socket, peerAddress: "192.168.1.2" }, { ...socket, localAddress: "0.0.0.0" }, { ...socket, peerAddress: "::ffff:127.0.0.1" }, { ...socket, localPort: 80 }]) {
    assert.equal(authorizeLocalBrowserRequest(request(session, csrf), badSocket, sessions, port).ok, false);
  }
  const invalidRequests: RequestOptions[] = [
    { url: `http://evil.example/api/insurai/chat` }, { url: `${origin}/api/insurai/chat?x=1` }, { url: `${origin}/api/insurai/other` }, { method: "GET" },
    { headers: { host: "evil.example" } }, { headers: { origin: "http://evil.example" } }, { headers: { origin: null } }, { headers: { "sec-fetch-site": "cross-site" } }, { headers: { "sec-fetch-site": null } },
    { headers: { "content-type": "text/plain" } }, { headers: { "content-encoding": "gzip" } }, { headers: { authorization: "Bearer secret" } }, { headers: { "x-forwarded-for": "127.0.0.1" } },
    { headers: { forwarded: "for=127.0.0.1" } }, { headers: { "x-original-url": "/" } }, { headers: { "x-insurai-csrf": "a".repeat(43) } }, { headers: { cookie: `insurai_demo_session=${session}; insurai_demo_session=${session}` } },
  ];
  for (const options of invalidRequests) assert.equal(authorizeLocalBrowserRequest(request(session, csrf, options), socket, sessions, port).ok, false);
  assert.equal(authorizeLocalBrowserRequest(request(session, csrf), socket, createSessions(), port).ok, false);
});

test("bounded JSON rejects excessive bytes, invalid lengths, malformed and invalid UTF-8", async () => {
  const sessions = createSessions();
  const { session, csrf } = sessions.issue(operator);
  assert.deepEqual(await readBoundedJson(request(session, csrf, { body: '{"x":"₹"}' }), 20), { x: "₹" });
  for (const options of [
    { body: "x".repeat(21) }, { body: "{" }, { body: "{}", headers: { "content-length": "99999" } }, { body: "{}", headers: { "content-length": "1" } }, { body: "{}", headers: { "content-length": "2, 2" } },
  ]) await assert.rejects(readBoundedJson(request(session, csrf, options), 20), /Invalid body/);
  const invalid = new Request(`${origin}/api/insurai/chat`, { method: "POST", body: new Uint8Array([0xff]) });
  await assert.rejects(readBoundedJson(invalid), /Invalid body/);
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({ pull(controller) { controller.enqueue(new Uint8Array(21)); }, cancel() { cancelled = true; } });
  const streaming = new Request(`${origin}/api/insurai/chat`, { method: "POST", body: stream, duplex: "half" } as RequestInit);
  await assert.rejects(readBoundedJson(streaming, 20), /Invalid body/);
  assert.equal(cancelled, true);
});

test("sessions are disabled outside the opted-in development process", () => {
  for (const settings of [{ ...env, NODE_ENV: "production" }, { ...env, NODE_ENV: "test" }, { ...env, INSURAI_LOCAL_DEMO_ENABLED: "0" }]) {
    const sessions = new LocalBrowserSessions(Date.now, 30 * 60_000, 8, settings);
    assert.throws(() => sessions.issue(operator), /disabled/);
    assert.equal(sessions.verify("a".repeat(43), "b".repeat(43)), null);
  }
  const settings = { ...env };
  const sessions = new LocalBrowserSessions(Date.now, 30 * 60_000, 8, settings);
  const secrets = sessions.issue(operator);
  settings.INSURAI_LOCAL_DEMO_ENABLED = "0";
  assert.equal(sessions.verify(secrets.session, secrets.csrf), null);
});
