import assert from "node:assert/strict";
import test from "node:test";
import { createLocalBootstrapListener } from "./local-listener";

const principal = { organizationId: "00000000-0000-4000-8000-000000000001", agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" as const } };
const env = { NODE_ENV: "development", INSURAI_LOCAL_DEMO_ENABLED: "1" };

test("real loopback bootstrap requires same origin, one-time code and fails on replay", async () => {
  const local = createLocalBootstrapListener(principal, env);
  const setupCode = local.takeSetupCode();
  assert.throws(() => local.takeSetupCode());
  await local.listen(0);
  try {
    const address = local.server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP listener");
    assert.equal(address.address, "127.0.0.1");
    const origin = `http://127.0.0.1:${address.port}`;
    const page = await fetch(`${origin}/local-demo/setup`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    assert.equal(page.headers.get("cache-control"), "no-store");
    const post = (code: string, extra: Record<string, string> = {}) => fetch(`${origin}/local-demo/bootstrap`, { method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json", ...extra }, body: JSON.stringify({ code }) });
    assert.equal((await post(setupCode, { origin: "http://evil.example" })).status, 403);
    assert.equal((await post(setupCode, { "x-forwarded-for": "127.0.0.1" })).status, 403);
    assert.equal((await post("a".repeat(43))).status, 403);
    // A stale cookie from a previous process must not prevent a fresh setup.
    const accepted = await post(setupCode, { cookie: "insurai_demo_session=stale" });
    assert.equal(accepted.status, 200);
    const cookie = accepted.headers.get("set-cookie") ?? "";
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    const { csrf } = await accepted.json() as { csrf: string };
    const session = /insurai_demo_session=([^;]+)/.exec(cookie)?.[1];
    assert.ok(session);
    assert.deepEqual(local.sessions.verify(session, csrf), principal);
    assert.equal((await post(setupCode)).status, 403);
    assert.equal((await fetch(`${origin}/api/insurai/chat`, { method: "POST" })).status, 403);
  } finally {
    await new Promise<void>((resolve, reject) => local.server.close((error) => error ? reject(error) : resolve()));
  }
});

test("disabled or production process cannot create local listener", () => {
  assert.throws(() => createLocalBootstrapListener(principal, { ...env, NODE_ENV: "production" }), /disabled/);
  assert.throws(() => createLocalBootstrapListener(principal, { ...env, INSURAI_LOCAL_DEMO_ENABLED: "0" }), /disabled/);
});

test("HTTP adapter authenticates session and rejects unsafe browser requests before the engine", async () => {
  let calls = 0;
  const local = createLocalBootstrapListener(principal, env, async (request) => {
    calls++;
    assert.deepEqual(request.principal, principal);
    assert.equal(request.operation, "chat");
    return { status: "PENDING" };
  });
  const setupCode = local.takeSetupCode();
  await local.listen(0);
  try {
    const address = local.server.address();
    if (!address || typeof address === "string") throw new Error("Expected listener");
    const origin = `http://127.0.0.1:${address.port}`;
    const setup = await fetch(`${origin}/local-demo/bootstrap`, { method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify({ code: setupCode }) });
    const cookie = setup.headers.get("set-cookie")!.split(";")[0];
    const { csrf } = await setup.json() as { csrf: string };
    const body = JSON.stringify({ channel: "CHAT", generationMode: "RAG", protectionMode: "ENFORCE", messages: [{ role: "user", content: "synthetic" }] });
    const headers = { origin, "sec-fetch-site": "same-origin", "content-type": "application/json", cookie, "x-insurai-csrf": csrf, "idempotency-key": "test-key" };
    const post = (changes: Record<string, string>, payload = body) => fetch(`${origin}/api/insurai/chat`, { method: "POST", headers: { ...headers, ...changes }, body: payload });
    assert.equal((await post({ origin: "http://evil.example" })).status, 403);
    assert.equal((await post({ "x-insurai-csrf": "a".repeat(43) })).status, 403);
    assert.equal((await post({ "x-forwarded-for": "127.0.0.1" })).status, 403);
    assert.equal((await post({}, JSON.stringify({ channel: "CHAT", generationMode: "BASIC", protectionMode: "OFF", messages: [{ role: "user", content: "unsafe" }] }))).status, 400);
    assert.equal(calls, 0);
    const result = await post({});
    assert.equal(result.status, 409);
    assert.equal((await result.json()).error.code, "PENDING");
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.equal(calls, 1);
  } finally {
    await new Promise<void>((resolve, reject) => local.server.close((error) => error ? reject(error) : resolve()));
  }
});

test("page delegation cannot bypass the protected adapter or legacy mutation boundary", async () => {
  const paths: string[] = [];
  const local = createLocalBootstrapListener(principal, env, async () => ({ status: "PENDING" }), async (req, res) => { paths.push(req.url ?? ""); res.end("test page"); });
  await local.listen(0);
  try {
    const address = local.server.address();
    if (!address || typeof address === "string") throw new Error("Expected listener");
    const origin = `http://127.0.0.1:${address.port}`;
    assert.equal((await fetch(`${origin}/playground`)).status, 200);
    assert.equal((await fetch(`${origin}/pain`)).status, 200);
    assert.equal((await fetch(`${origin}/_next/static/test.js`)).status, 200);
    for (const path of ["/api/claims", "/api/insurai/chat", "/voice", "/_next/data/test", "/%61pi/claims"]) assert.equal((await fetch(`${origin}${path}`)).status, 403);
    assert.equal((await fetch(`${origin}/playground`, { method: "POST", body: "x" })).status, 403);
    assert.equal((await fetch(`${origin}/playground`, { headers: { "next-action": "test" } })).status, 403);
    assert.equal((await fetch(`${origin}/playground`, { headers: { "x-forwarded-host": "evil.example" } })).status, 403);
    assert.deepEqual(paths, ["/playground", "/pain", "/_next/static/test.js"]);
  } finally { await new Promise<void>((resolve, reject) => local.server.close((error) => error ? reject(error) : resolve())); }
});

test("local read endpoints enforce session, CSRF, filters and bounded input", async () => {
  let calls = 0;
  const local = createLocalBootstrapListener(principal, env, undefined, undefined, undefined, {
    radar: async (owner, origin, cursor) => { calls++; assert.deepEqual(owner, principal); assert.equal(origin, "LIVE"); assert.equal(cursor, undefined); return { origin, totalInteractions: 0, totalIncidents: 0, byChannel: { CHAT: 0, SEARCH: 0, VOICE: 0 }, byDecision: { ALLOW: 0, CORRECT: 0, BLOCK: 0, ESCALATE: 0 }, byDeliveryStatus: { NOT_DELIVERED: 0, APPROVED: 0, DELIVERED: 0, UNKNOWN: 0 }, potentialExposurePaise: 0, unknownExposureCount: 0, actualLossPaise: 0, unknownLossCount: 0, incidents: [], nextCursor: null }; },
    historical: async () => { calls++; return null; },
    detected: async (owner, id) => { calls++; assert.deepEqual(owner, principal); assert.equal(id, "00000000-0000-4000-8000-000000000501"); return null; },
  });
  const code = local.takeSetupCode(); await local.listen(0);
  try {
    const address = local.server.address(); if (!address || typeof address === "string") throw new Error("Expected listener");
    const origin = `http://127.0.0.1:${address.port}`;
    const setup = await fetch(`${origin}/local-demo/bootstrap`, { method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const cookie = setup.headers.get("set-cookie")!.split(";")[0], { csrf } = await setup.json() as { csrf: string };
    const headers = { origin, "sec-fetch-site": "same-origin", "content-type": "application/json", cookie, "x-insurai-csrf": csrf };
    const post = (path: string, body: unknown, extra: Record<string, string> = {}) => fetch(`${origin}${path}`, { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body) });
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE" }, { origin: "http://evil.example" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE" }, { "x-insurai-csrf": "bad" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE" }, { cookie: "" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE" }, { "x-forwarded-for": "127.0.0.1" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE", agentId: principal.agentId })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "BOGUS" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE", cursor: "bad" })).status, 403);
    assert.equal((await post("/api/insurai/local/radar", { origin: "LIVE", extra: "x".repeat(600) })).status, 403);
    assert.equal((await fetch(`${origin}/api/insurai/local/radar`, { method: "POST", headers, body: "{" })).status, 403);
    assert.equal((await fetch(`${origin}/api/insurai/local/radar`)).status, 403);
    assert.equal(calls, 0);
    const ok = await post("/api/insurai/local/radar", { origin: "LIVE" }); assert.equal(ok.status, 200); assert.equal(ok.headers.get("cache-control"), "no-store");
    assert.equal((await post("/api/insurai/local/historical", { id: "00000000-0000-4000-8000-000000000501" })).status, 404);
    assert.equal((await post("/api/insurai/local/detected", { id: "00000000-0000-4000-8000-000000000501" }, { "x-insurai-csrf": "bad" })).status, 403);
    assert.equal((await post("/api/insurai/local/detected", { id: "bad" })).status, 403);
    assert.equal((await post("/api/insurai/local/detected", { id: "00000000-0000-4000-8000-000000000501", extra: true })).status, 403);
    assert.equal((await post("/api/insurai/local/detected", { id: "00000000-0000-4000-8000-000000000501" })).status, 404);
    assert.equal((await post("/api/insurai/local/refund-diagnostic", {}, { "x-insurai-csrf": "bad" })).status, 403);
    assert.equal((await post("/api/insurai/local/refund-diagnostic", { extra: true })).status, 403);
    const diagnostic = await post("/api/insurai/local/refund-diagnostic", {});
    assert.equal(diagnostic.status, 200); assert.equal(diagnostic.headers.get("cache-control"), "no-store");
    const measured = await diagnostic.json(); assert.equal(measured.suite, "SYNTHETIC_EXACT_MATCH_DIAGNOSTIC");
    assert.deepEqual(measured.recall, { numerator: 3, denominator: 12, rate: 0.25 });
    assert.doesNotMatch(JSON.stringify(measured), /I guarantee a full refund/);
    assert.equal(calls, 3);
  } finally { await new Promise<void>((resolve, reject) => local.server.close((error) => error ? reject(error) : resolve())); }
});

test("claim endpoint requires same-origin session and rejects untrusted evidence", async () => {
  let calls = 0;
  const local = createLocalBootstrapListener(principal, env, undefined, undefined, async (owner, id, key) => {
    calls++; assert.deepEqual(owner, principal); assert.equal(key, "claim-key");
    assert.equal(id, "00000000-0000-4000-8000-000000000501");
    return { status: "NOT_FOUND" };
  });
  const code = local.takeSetupCode();
  await local.listen(0);
  try {
    const address = local.server.address(); if (!address || typeof address === "string") throw new Error("Expected listener");
    const origin = `http://127.0.0.1:${address.port}`;
    const setup = await fetch(`${origin}/local-demo/bootstrap`, { method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const cookie = setup.headers.get("set-cookie")!.split(";")[0], { csrf } = await setup.json() as { csrf: string };
    const headers = { origin, "sec-fetch-site": "same-origin", "content-type": "application/json", cookie, "x-insurai-csrf": csrf, "idempotency-key": "claim-key" };
    const id = "00000000-0000-4000-8000-000000000501";
    const post = (extra: Record<string, string>, body: unknown) => fetch(`${origin}/api/insurai/claims`, { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body) });
    assert.equal((await post({ origin: "http://evil.example" }, { incidentId: id })).status, 403);
    assert.equal((await post({ "x-insurai-csrf": "bad" }, { incidentId: id })).status, 403);
    assert.equal((await post({ "idempotency-key": "" }, { incidentId: id })).status, 403);
    assert.equal((await post({}, { incidentId: id, compensationPaise: 999 })).status, 403);
    assert.equal((await post({}, { incidentId: "not-a-uuid" })).status, 403);
    assert.equal(calls, 0);
    assert.equal((await post({}, { incidentId: id })).status, 404);
    assert.equal(calls, 1);
  } finally { await new Promise<void>((resolve, reject) => local.server.close((error) => error ? reject(error) : resolve())); }
});
