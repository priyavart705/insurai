import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import test from "node:test";
import { Pool } from "pg";
import { hostedHttp } from "./http";

const url = process.env.INSURAI_HOSTED_TEST_DATABASE_URL;

test("hosted HTTP sign-in, authorization, free text, replay and safe failures", { skip: !url }, async () => {
  if (!url) return;
  const target = new URL(url);
  const host = target.searchParams.get("host") ?? target.hostname;
  if (!(host.startsWith("/") || ["localhost", "127.0.0.1", "[::1]"].includes(host)) || !target.pathname.endsWith("_test")) throw new Error("Disposable local _test database required");
  let calls = 0;
  const provider = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += String(chunk);
    const parsed = JSON.parse(body);
    assert.equal(parsed.max_tokens, 400);
    calls++;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: "Fake candidate for local test" } }] }));
  });
  await new Promise<void>((resolve) => provider.listen(0, "127.0.0.1", resolve));
  const address = provider.address();
  if (!address || typeof address === "string") throw new Error("Fake provider unavailable");
  Object.assign(process.env, {
    DATABASE_URL: url, INSURAI_DEMO_ORIGIN: "http://localhost:4338", INSURAI_DEMO_PASSWORD: "local-test-password-123456789", INSURAI_DEMO_SESSION_KEY: "local-test-session-key-1234567890123456789",
    INSURAI_PROVIDER_BUDGET_CONFIRMED: "1", LLM_BASE_URL: `http://127.0.0.1:${address.port}/v1`, LLM_API_KEY: "fake-only", LLM_MODEL: "fake-model",
  });
  const headers = { origin: "http://localhost:4338", "content-type": "application/json", "x-insurai-request": "1" };
  const input = { channel: "SEARCH", mode: "RAG", question: "What is the laptop warranty?", orderId: "NC-1002" };
  const key = randomUUID();
  const make = (body: unknown, extra: Record<string, string> = {}) => new Request("http://localhost:4338/api/insurai/hosted/interact", { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body) });
  try {
    assert.equal((await hostedHttp(make(input, { "idempotency-key": key }), "interact")).status, 401);
    assert.equal((await hostedHttp(make(input, { origin: "https://evil.example", "idempotency-key": key }), "interact")).status, 403);
    assert.equal((await hostedHttp(make({ password: "wrong" }), "login")).status, 401);
    const login = await hostedHttp(make({ password: process.env.INSURAI_DEMO_PASSWORD }), "login");
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie");
    assert.ok(cookie);
    const authenticated = { cookie, "idempotency-key": key };
    const first = await hostedHttp(make(input, authenticated), "interact");
    assert.equal(first.status, 200);
    const answer = await first.json();
    assert.equal(answer.kind, "UNVERIFIED_CANDIDATE");
    assert.equal(answer.model, "fake-model");
    assert.ok(answer.sources.some((source: { documentId: string }) => source.documentId === "WARRANTY"));
    const replay = await hostedHttp(make(input, authenticated), "interact");
    assert.deepEqual(await replay.json(), answer);
    assert.equal(calls, 1);
    assert.equal((await hostedHttp(make({ ...input, question: "different" }, authenticated), "interact")).status, 409);
    assert.equal((await hostedHttp(make({ ...input, mode: "MONITOR" }, { ...authenticated, "idempotency-key": randomUUID() }), "interact")).status, 400);
    const protectedResult = await hostedHttp(make({ ...input, mode: "PROTECTED" }, { ...authenticated, "idempotency-key": randomUUID() }), "interact");
    assert.equal((await protectedResult.json()).kind, "SAFE_ESCALATION");
    assert.equal(calls, 1);
    const logout = await hostedHttp(make({}, { cookie }), "logout");
    assert.match(logout.headers.get("set-cookie") ?? "", /Max-Age=0/);
  } finally {
    await new Promise<void>((resolve, reject) => provider.close((err) => err ? reject(err) : resolve()));
    // getPool has its own idle pool, which closes naturally; this independent pool checks availability only.
    const pool = new Pool({ connectionString: url });
    await pool.end();
  }
});
