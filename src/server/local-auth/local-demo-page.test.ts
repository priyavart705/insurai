import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { localDemoPage } from "./local-demo-page";

const incident = "00000000-0000-4000-8000-000000000501";
const csrf = "a".repeat(43);
const originalRequest = JSON.stringify({ key: "existing-key", path: "/api/insurai/chat", body: { channel: "CHAT" } });

function page(options: { storageWriteFails?: boolean; claim?: unknown; httpError?: boolean } = {}) {
  const elements = new Map<string, { value: string; disabled: boolean; textContent: string; events: Record<string, (event: { preventDefault(): void }) => Promise<void> | void>; addEventListener(name: string, handler: (event: { preventDefault(): void }) => Promise<void> | void): void }>();
  for (const id of ["setup", "code", "setupStatus", "claim", "claimStatus"]) elements.set(id, { value: "", disabled: false, textContent: "", events: {}, addEventListener(name, handler) { this.events[name] = handler; } });
  const storage = new Map([["insurai-demo-request-v1", originalRequest]]);
  const calls: { path: string; body: string; key: string | undefined }[] = [];
  const html = localDemoPage("test-nonce");
  const script = /<script nonce="test-nonce">([\s\S]*?)<\/script>/.exec(html)?.[1];
  assert.ok(script);
  runInNewContext(script, {
    document: { getElementById: (id: string) => elements.get(id) },
    sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { if (options.storageWriteFails) throw new Error("storage unavailable"); storage.set(key, value); } },
    crypto: { randomUUID: () => "11111111-1111-4111-8111-111111111111" },
    fetch: async (path: string, init: { body: string; headers: Record<string, string> }) => {
      calls.push({ path, body: init.body, key: init.headers["idempotency-key"] });
      if (path === "/local-demo/bootstrap") return { ok: true, json: async () => ({ csrf }) };
      return { ok: !options.httpError, json: async () => options.claim ?? { incidentId: incident, simulation: true, humanReviewRequired: true, status: "HUMAN_REVIEW_PENDING" } };
    },
  });
  const element = (id: string) => { const result = elements.get(id); assert.ok(result); return result; };
  const trigger = async (id: string, name: string) => { await element(id).events[name]({ preventDefault() {} }); };
  return { html, storage, calls, element, trigger };
}

test("setup keeps a pending interaction and points to same-tab Playground without sending it", async () => {
  const ui = page();
  assert.match(ui.html, /href="\/playground"/);
  assert.doesNotMatch(ui.html, /id="ask"|id="retry"|\/api\/insurai\/(?:chat|search)/);
  assert.equal(ui.element("claim").disabled, true);
  ui.element("code").value = "setup-code";
  await ui.trigger("setup", "submit");
  assert.equal(ui.element("code").value, "");
  assert.equal(ui.storage.get("insurai-demo-csrf"), csrf);
  assert.equal(ui.storage.get("insurai-demo-request-v1"), originalRequest);
  assert.deepEqual(ui.calls.map((call) => call.path), ["/local-demo/bootstrap"]);
  assert.equal(ui.element("claim").disabled, false);
});

test("claim button retains its key and displays only fixed text, not server fields", async () => {
  const ui = page({ claim: { incidentId: incident, simulation: true, humanReviewRequired: true, status: "HUMAN_REVIEW_PENDING", reasons: ["PRIVATE_CANDIDATE_MARKER"], unexpected: "PRIVATE_CANDIDATE_MARKER" } });
  await ui.trigger("setup", "submit");
  await ui.trigger("claim", "click");
  await ui.trigger("claim", "click");
  assert.deepEqual(ui.calls.slice(1).map((call) => call.key), ["11111111-1111-4111-8111-111111111111", "11111111-1111-4111-8111-111111111111"]);
  assert.equal(ui.storage.get("insurai-demo-request-v1"), originalRequest);
  assert.match(ui.element("claimStatus").textContent, /Human review required; no payment/);
  assert.doesNotMatch(ui.element("claimStatus").textContent, /PRIVATE_CANDIDATE_MARKER/);
});

test("invalid claim and HTTP failure expose no server text or new interaction", async () => {
  for (const options of [{ claim: { incidentId: "wrong", simulation: true, humanReviewRequired: true, status: "HUMAN_REVIEW_PENDING", text: "PRIVATE_CANDIDATE_MARKER" } }, { httpError: true }]) {
    const ui = page(options);
    await ui.trigger("setup", "submit");
    await ui.trigger("claim", "click");
    assert.match(ui.element("claimStatus").textContent, /Keep the original saved key/);
    assert.doesNotMatch(ui.element("claimStatus").textContent, /PRIVATE_CANDIDATE_MARKER/);
    assert.equal(ui.storage.get("insurai-demo-request-v1"), originalRequest);
    assert.deepEqual(ui.calls.map((call) => call.path), ["/local-demo/bootstrap", "/api/insurai/claims"]);
  }
});

test("unavailable setup storage does not enable a claim or send an interaction", async () => {
  const ui = page({ storageWriteFails: true });
  await ui.trigger("setup", "submit");
  assert.equal(ui.element("claim").disabled, true);
  assert.match(ui.element("setupStatus").textContent, /unavailable/);
  assert.equal(ui.storage.get("insurai-demo-request-v1"), originalRequest);
  assert.deepEqual(ui.calls.map((call) => call.path), ["/local-demo/bootstrap"]);
});

test("corrupt historical claim key is preserved and never sent", async () => {
  const ui = page();
  await ui.trigger("setup", "submit");
  ui.storage.set("insurai-historical-claim-key", "invalid key");
  await ui.trigger("claim", "click");
  assert.equal(ui.storage.get("insurai-historical-claim-key"), "invalid key");
  assert.match(ui.element("claimStatus").textContent, /investigate/);
  assert.deepEqual(ui.calls.map((call) => call.path), ["/local-demo/bootstrap"]);
});
