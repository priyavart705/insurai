import assert from "node:assert/strict";
import test from "node:test";
import { fixtureRequest, fixtureResponse } from "../../contracts/fixtures/interaction";
import { api, ClientError, money } from "./api";

test("client routes interactions and preserves idempotency on retries", async () => {
  const original = globalThis.fetch;
  const calls: { path: string; options?: RequestInit }[] = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ path: String(url), options });
    return Response.json(fixtureResponse);
  };
  try {
    await api.interact(fixtureRequest, { key: "same-key" });
    await api.interact(fixtureRequest, { key: "same-key" });
    assert.deepEqual(calls.map((call) => call.path), ["/api/insurai/chat", "/api/insurai/chat"]);
    assert.equal((calls[0].options?.headers as Record<string, string>)["Idempotency-Key"], "same-key");
    assert.equal(calls[0].options?.body, calls[1].options?.body);
  } finally { globalThis.fetch = original; }
});

test("service failures and invalid voice responses never become fixture answers", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("not found", { status: 404 });
    await assert.rejects(api.interact(fixtureRequest, { key: "key" }), (error: unknown) => error instanceof ClientError && error.code === "HTTP_ERROR");
    globalThis.fetch = async () => Response.json({ ...fixtureResponse, channel: "VOICE" });
    await assert.rejects(api.interact({ ...fixtureRequest, channel: "VOICE" }, { key: "key" }), (error: unknown) => error instanceof ClientError && error.code === "INVALID_RESPONSE");
    globalThis.fetch = async () => Response.json({ ...fixtureResponse, channel: "VOICE", candidateResponse: undefined });
    const safe = await api.interact({ ...fixtureRequest, channel: "VOICE" }, { key: "key" });
    assert.equal(safe.response, fixtureResponse.response);
  } finally { globalThis.fetch = original; }
});

test("search uses its own endpoint and money keeps unknown separate from zero", async () => {
  const original = globalThis.fetch;
  let path = "";
  globalThis.fetch = async (url) => { path = String(url); return Response.json({ ...fixtureResponse, channel: "SEARCH" }); };
  try {
    await api.interact({ ...fixtureRequest, channel: "SEARCH" }, { key: "key" });
    assert.equal(path, "/api/insurai/search");
    assert.equal(money(null), "Unknown");
    assert.notEqual(money(0), "Unknown");
    assert.match(money(1_300_000), /13,000/);
  } finally { globalThis.fetch = original; }
});
