import assert from "node:assert/strict";
import test from "node:test";
import { requireHistoricalClaimKey, reserveHistoricalClaimKey } from "./local-claim-key";

function storage() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
}

test("persists and reuses a historical claim key across reloads and setup", () => {
  const store = storage();
  assert.equal(reserveHistoricalClaimKey(store, () => "key-1"), "key-1");
  assert.equal(reserveHistoricalClaimKey(store, () => "key-2"), "key-1");
  requireHistoricalClaimKey(store, "key-1");
  store.setItem("insurai-historical-claim-key", "setup-key");
  assert.equal(reserveHistoricalClaimKey(store, () => "key-2"), "setup-key");
  assert.throws(() => requireHistoricalClaimKey(store, "key-1"));
  assert.throws(() => reserveHistoricalClaimKey(store, () => "key-2", "key-1"));
});

test("corrupt, unavailable, or silently failed storage blocks submission", () => {
  const store = storage(); store.setItem("insurai-historical-claim-key", "bad key");
  assert.throws(() => reserveHistoricalClaimKey(store, () => "new-key"));
  assert.equal(store.getItem("insurai-historical-claim-key"), "bad key");
  assert.throws(() => reserveHistoricalClaimKey({ ...storage(), setItem: () => {} }, () => "key"));
  assert.throws(() => reserveHistoricalClaimKey({ ...storage(), getItem: () => { throw new Error("private message"); } }, () => "key"), /Claim recovery is unavailable/);
  assert.throws(() => requireHistoricalClaimKey(storage(), "key"));
  assert.throws(() => reserveHistoricalClaimKey(storage(), () => "replacement", "original"));
});
