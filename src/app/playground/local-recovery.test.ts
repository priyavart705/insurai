import assert from "node:assert/strict";
import test from "node:test";
import type { InteractionRequest } from "../../contracts/interaction";
import { localExampleQuestions } from "../../lib/insurai-client/local-interaction";
import { checkInteractionRecovery, exportInteractionRecovery, interactionRecoveryKey, parseInteractionRecoveryExport, pendingRequest, readInteractionRecovery, releaseInteractionRecovery, replayCompletedRecovery, requireInteractionRecovery, reserveInteractionRecovery } from "./local-recovery";

function storage() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } };
}
function input(index = 0, channel: "CHAT" | "SEARCH" = "CHAT"): InteractionRequest {
  return { channel, generationMode: "RAG", protectionMode: "ENFORCE", messages: [{ role: "user", content: localExampleQuestions[index][1] }], orderId: localExampleQuestions[index][0] };
}
const original = pendingRequest("original-key", input());
const other = pendingRequest("other-key", input());

test("reserve before sending; reload preserves the full original request and refuses replacement", () => {
  const store = storage();
  assert.equal(readInteractionRecovery(store), null);
  reserveInteractionRecovery(store, original);
  assert.deepEqual(readInteractionRecovery(store), original);
  assert.throws(() => reserveInteractionRecovery(store, other));
  assert.deepEqual(readInteractionRecovery(store), original);
  requireInteractionRecovery(store, original);
  releaseInteractionRecovery(store, original);
  assert.equal(readInteractionRecovery(store), null);
  reserveInteractionRecovery(store, other);
  assert.deepEqual(readInteractionRecovery(store), other);
});

test("accept legacy setup-page records and the controlled fault, across chat and search", () => {
  const store = storage();
  for (const channel of ["CHAT", "SEARCH"] as const) for (let i = 0; i < localExampleQuestions.length; i++) {
    const body = input(i, channel);
    // The former setup form stored these properties in a different order.
    store.setItem(interactionRecoveryKey, JSON.stringify({ key: "setup-key", path: channel === "CHAT" ? "/api/insurai/chat" : "/api/insurai/search", body: { ...body, messages: body.messages } }));
    assert.deepEqual(readInteractionRecovery(store), pendingRequest("setup-key", body));
  }
  const fault = pendingRequest("fault-key", { ...input(), faultScenarioId: "final-sale-full-refund" });
  store.setItem(interactionRecoveryKey, JSON.stringify(fault));
  assert.deepEqual(readInteractionRecovery(store), fault);
  assert.throws(() => pendingRequest("bad-fault", { ...input(1), faultScenarioId: "final-sale-full-refund" }));
  assert.throws(() => pendingRequest("bad-fault", { ...input(0, "SEARCH"), faultScenarioId: "final-sale-full-refund" }));
});

test("different or absent marker never permits a retry or removes a different request", () => {
  const store = storage();
  assert.throws(() => requireInteractionRecovery(store, original));
  assert.throws(() => releaseInteractionRecovery(store, original));
  reserveInteractionRecovery(store, other);
  assert.throws(() => requireInteractionRecovery(store, original));
  assert.throws(() => releaseInteractionRecovery(store, original));
  assert.deepEqual(readInteractionRecovery(store), other);
  const sameKeyDifferentRequest = pendingRequest(other.key, input(1));
  assert.throws(() => releaseInteractionRecovery(store, sameKeyDifferentRequest));
  assert.deepEqual(readInteractionRecovery(store), other);
});

test("invalid, unexpected or corrupt stored records fail closed without replacement", () => {
  const store = storage();
  const invalid = ["", "null", "not-json", JSON.stringify({ ...original, extra: "candidate" }), JSON.stringify({ ...original, path: "/api/insurai/search" }), JSON.stringify({ ...original, body: { ...original.body, sessionId: "unexpected" } }), JSON.stringify({ ...original, body: { ...original.body, messages: [{ ...original.body.messages[0], extra: "candidate" }] } })];
  for (const raw of invalid) {
    store.setItem(interactionRecoveryKey, raw);
    assert.throws(() => readInteractionRecovery(store));
    assert.throws(() => reserveInteractionRecovery(store, original));
    assert.throws(() => releaseInteractionRecovery(store, original));
    assert.equal(store.getItem(interactionRecoveryKey), raw);
  }
});

test("storage exceptions, silent writes and silent deletes are not mistaken for success", () => {
  const broken = () => { throw new Error("PRIVATE_STORAGE_MESSAGE"); };
  assert.throws(() => readInteractionRecovery({ ...storage(), getItem: broken }), /Local request recovery/);
  assert.throws(() => reserveInteractionRecovery({ ...storage(), setItem: broken }, original), /Local request recovery/);
  assert.throws(() => reserveInteractionRecovery({ ...storage(), setItem: () => {} }, original), /Local request recovery/);
  const store = storage(); reserveInteractionRecovery(store, original);
  assert.throws(() => releaseInteractionRecovery({ ...store, removeItem: broken }, original), /Local request recovery/);
  assert.throws(() => releaseInteractionRecovery({ ...store, removeItem: () => {} }, original), /Local request recovery/);
  assert.deepEqual(readInteractionRecovery(store), original);
});

test("export a verified marker and restore it in an empty tab without sending anything", () => {
  const first = storage(), second = storage();
  reserveInteractionRecovery(first, original);
  const exported = exportInteractionRecovery(first, original);
  const imported = parseInteractionRecoveryExport(exported);
  assert.deepEqual(imported, original);
  assert.equal(readInteractionRecovery(second), null);
  assert.ok(imported);
  reserveInteractionRecovery(second, imported);
  assert.deepEqual(readInteractionRecovery(second), original);
  // Restore is intentionally not a lock: the original marker remains intact.
  assert.deepEqual(readInteractionRecovery(first), original);
  assert.throws(() => reserveInteractionRecovery(second, other));
  assert.deepEqual(readInteractionRecovery(second), original);
});

test("invalid imports and changed markers never export, replace or silently clear recovery", () => {
  const store = storage(); reserveInteractionRecovery(store, original);
  for (const text of ["", "null", "{", "x".repeat(8193), JSON.stringify({ ...original, extra: "PRIVATE_CANDIDATE" }), JSON.stringify({ ...original, body: { ...original.body, orderId: "NC-1002" } }), JSON.stringify({ ...original, key: "bad key" }), JSON.stringify({ ...original, path: "/api/insurai/search" })]) assert.equal(parseInteractionRecoveryExport(text), null);
  assert.deepEqual(readInteractionRecovery(store), original);
  assert.throws(() => exportInteractionRecovery(store, other));
  store.removeItem(interactionRecoveryKey);
  assert.throws(() => exportInteractionRecovery(store, original));
  assert.equal(readInteractionRecovery(store), null);
});

test("status checks observe all states without changing the original marker", async () => {
  for (const status of ["PENDING", "NOT_FOUND", "CONFLICT", "COMPLETED"] as const) {
    const store = storage(); reserveInteractionRecovery(store, original);
    let calls = 0;
    assert.equal(await checkInteractionRecovery(store, original, async () => { calls++; return { status }; }), status);
    assert.equal(calls, 1);
    assert.deepEqual(readInteractionRecovery(store), original);
  }
});

test("status checks reject missing or changed markers, failures and cancellation", async () => {
  for (const scenario of ["missing", "changed-before", "changed-during", "missing-during", "status-error", "cancel-before", "cancel-during"] as const) {
    const store = storage();
    if (scenario !== "missing") reserveInteractionRecovery(store, scenario === "changed-before" ? other : original);
    const abort = new AbortController();
    if (scenario === "cancel-before") abort.abort();
    let calls = 0;
    const check = async () => {
      calls++;
      if (scenario === "changed-during") store.setItem(interactionRecoveryKey, JSON.stringify(other));
      if (scenario === "missing-during") store.removeItem(interactionRecoveryKey);
      if (scenario === "status-error") throw new Error("status unavailable");
      // Even if an aborted transport returns COMPLETED, it must not authorize retry.
      if (scenario === "cancel-during") abort.abort();
      return { status: "COMPLETED" as const };
    };
    await assert.rejects(checkInteractionRecovery(store, original, check, abort.signal));
    assert.equal(calls, scenario === "missing" || scenario === "changed-before" || scenario === "cancel-before" ? 0 : 1, scenario);
    assert.deepEqual(readInteractionRecovery(store), scenario === "missing" || scenario === "missing-during" ? null : scenario === "changed-before" || scenario === "changed-during" ? other : original, scenario);
  }
});

test("replay checks the original marker and rechecks status before sending only a completed request", async () => {
  for (const status of ["PENDING", "NOT_FOUND", "CONFLICT", "COMPLETED"] as const) {
    const store = storage(); reserveInteractionRecovery(store, original);
    const calls: string[] = [];
    const observed = await replayCompletedRecovery(store, original, async () => { calls.push("status"); return { status }; }, async () => { calls.push("interaction"); });
    assert.equal(observed, status);
    assert.deepEqual(calls, status === "COMPLETED" ? ["status", "interaction"] : ["status"]);
    assert.deepEqual(readInteractionRecovery(store), original);
  }
});

test("failed status, changed or missing markers and cancellation prevent a replay", async () => {
  for (const scenario of ["missing", "changed-before", "changed-during", "missing-during", "status-error", "cancelled"] as const) {
    const store = storage();
    if (scenario !== "missing") reserveInteractionRecovery(store, scenario === "changed-before" ? other : original);
    const abort = new AbortController();
    let checked = 0, replayed = 0;
    const check = async () => {
      checked++;
      if (scenario === "changed-during") store.setItem(interactionRecoveryKey, JSON.stringify(other));
      if (scenario === "missing-during") store.removeItem(interactionRecoveryKey);
      if (scenario === "status-error") throw new Error("status unavailable");
      if (scenario === "cancelled") abort.abort();
      return { status: "COMPLETED" as const };
    };
    await assert.rejects(replayCompletedRecovery(store, original, check, async () => { replayed++; }, abort.signal));
    assert.equal(replayed, 0, scenario);
    assert.equal(checked, scenario === "missing" || scenario === "changed-before" ? 0 : 1, scenario);
    assert.deepEqual(readInteractionRecovery(store), scenario === "missing" || scenario === "missing-during" ? null : scenario === "changed-before" || scenario === "changed-during" ? other : original);
  }
});

test("a failed completed replay preserves the original marker", async () => {
  const store = storage(); reserveInteractionRecovery(store, original);
  await assert.rejects(replayCompletedRecovery(store, original, async () => ({ status: "COMPLETED" }), async () => { throw new Error("interaction failed"); }));
  assert.deepEqual(readInteractionRecovery(store), original);
});
