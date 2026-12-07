import assert from "node:assert/strict";
import test from "node:test";
import { checkOrigin, createSession, hasSession, hostedConfig, passwordMatches, readJson, sessionCookie } from "./boundary";

const config = hostedConfig({ INSURAI_DEMO_ORIGIN: "https://demo.example", INSURAI_DEMO_PASSWORD: "example-password-123456789", INSURAI_DEMO_SESSION_KEY: "example-session-key-1234567890123456789" });
const headers = { origin: "https://demo.example", "content-type": "application/json", "x-insurai-request": "1" };

test("hosted config requires strong secrets and a valid origin", () => {
  assert.throws(() => hostedConfig({}));
  assert.throws(() => hostedConfig({ INSURAI_DEMO_ORIGIN: "http://example.com", INSURAI_DEMO_PASSWORD: config.password, INSURAI_DEMO_SESSION_KEY: config.sessionKey }));
  assert.equal(passwordMatches(config.password, config), true);
  assert.equal(passwordMatches("incorrect", config), false);
});

test("origin and signed session are enforced, including expiration", () => {
  const token = createSession(config, 2_000_000_000_000);
  const cookie = sessionCookie(token, config);
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  assert.match(cookie, /Secure/);
  const request = new Request("https://demo.example/api", { method: "POST", headers: { ...headers, cookie } });
  assert.equal(checkOrigin(request, config), true);
  assert.equal(hasSession(request, config, 2_000_000_000_000), true);
  assert.equal(hasSession(request, config, 2_000_000_000_000 + 4 * 60 * 60 * 1000), false);
  assert.equal(hasSession(new Request(request.url, { headers: { cookie: cookie.replace(token, `${token}x`) } }), config, 2_000_000_000_000), false);
  assert.equal(checkOrigin(new Request(request.url, { headers: { ...headers, origin: "https://evil.example" } }), config), false);
  assert.equal(checkOrigin(new Request(request.url, { headers: { origin: headers.origin, "content-type": "application/json" } }), config), false);
});

test("body cap rejects oversized data", async () => {
  await assert.rejects(readJson(new Request("https://demo.example", { method: "POST", body: JSON.stringify({ text: "x".repeat(100) }) }), 50));
  assert.deepEqual(await readJson(new Request("https://demo.example", { method: "POST", body: JSON.stringify({ text: "ok" }) }), 50), { text: "ok" });
});
