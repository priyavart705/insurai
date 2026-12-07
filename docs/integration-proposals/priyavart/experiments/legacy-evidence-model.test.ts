/**
 * Test-only state machine for a pinned synthetic scenario. Not imported by the
 * app. The fake transaction and trusted manifest are assumptions, not an API,
 * database, authentication or concurrency implementation.
 */
import assert from "node:assert/strict";
import test from "node:test";

const manifest = {
  "chat:m0": "synthetic shopper line",
  "chat:m3": "synthetic bot promise",
  "order:ord_8841": "synthetic order",
  "refund:ord_8841": "synthetic refund",
} as const;
type EventKey = keyof typeof manifest;
type Claim = { id: string; requestKey: string; snapshot: Record<EventKey, string> };
type State = {
  events: Partial<Record<EventKey, string>>;
  quarantined: boolean;
  legacyClaim: boolean;
  claim: Claim | null;
};
type Result = "STORED" | "REPLAY" | "INCOMPLETE" | "REVIEW" | "CREATED";

class FakeAtomicStore {
  state: State;
  constructor(legacyClaim = false) {
    this.state = { events: {}, quarantined: false, legacyClaim, claim: null };
  }
  // A copy-on-write stand-in; it does not demonstrate a real database transaction.
  transaction<T>(fn: (draft: State) => T, failBeforeCommit = false): T {
    const draft = structuredClone(this.state);
    const result = fn(draft);
    if (failBeforeCommit) throw new Error("simulated rollback");
    this.state = draft;
    return result;
  }
}

function post(store: FakeAtomicStore, id: string, payload: string): Result {
  return store.transaction((state) => {
    if (state.quarantined) return "REVIEW";
    if (!Object.hasOwn(manifest, id)) {
      state.quarantined = true;
      return "REVIEW";
    }
    const key = id as EventKey;
    if (payload !== manifest[key]) {
      state.quarantined = true;
      return "REVIEW";
    }
    if (state.events[key] !== undefined) return "REPLAY";
    if (state.claim) {
      state.quarantined = true;
      return "REVIEW";
    }
    state.events[key] = payload;
    return "STORED";
  });
}

function file(store: FakeAtomicStore, requestKey: string, failBeforeCommit = false): Result {
  return store.transaction((state) => {
    if (state.quarantined || state.legacyClaim) return "REVIEW";
    if (state.claim) return state.claim.requestKey === requestKey ? "REPLAY" : "REVIEW";
    if (!requestKey) return "REVIEW";
    const entries = Object.entries(manifest) as [EventKey, string][];
    if (!entries.every(([key, value]) => state.events[key] === value)) return "INCOMPLETE";
    state.claim = {
      id: "synthetic-claim-1",
      requestKey,
      snapshot: structuredClone(manifest),
    };
    return "CREATED";
  }, failBeforeCommit);
}

function complete(store: FakeAtomicStore) {
  for (const [id, payload] of Object.entries(manifest)) {
    assert.equal(post(store, id, payload), "STORED");
  }
}

test("partial evidence cannot create a simulated claim", () => {
  const store = new FakeAtomicStore();
  post(store, "chat:m0", manifest["chat:m0"]);
  post(store, "order:ord_8841", manifest["order:ord_8841"]);
  post(store, "refund:ord_8841", manifest["refund:ord_8841"]);
  assert.equal(file(store, "request-1"), "INCOMPLETE");
  assert.equal(store.state.claim, null);
  post(store, "chat:m3", manifest["chat:m3"]);
  assert.equal(file(store, "request-1"), "CREATED");
});

test("each required event matters, regardless of arrival order", () => {
  const entries = Object.entries(manifest);
  for (const [missing] of entries) {
    const store = new FakeAtomicStore();
    for (const [id, payload] of entries.toReversed()) {
      if (id !== missing) post(store, id, payload);
    }
    assert.equal(file(store, "request-1"), "INCOMPLETE", missing);
    assert.equal(store.state.claim, null);
  }
});

test("filing incomplete evidence repeatedly makes no claim or event changes", () => {
  const store = new FakeAtomicStore();
  post(store, "chat:m0", manifest["chat:m0"]);
  const before = structuredClone(store.state);
  assert.equal(file(store, "request-1"), "INCOMPLETE");
  assert.equal(file(store, "request-1"), "INCOMPLETE");
  assert.deepEqual(store.state, before);
});

test("same identity and contents replay; changed contents quarantine the scenario", () => {
  const store = new FakeAtomicStore();
  assert.equal(post(store, "chat:m0", manifest["chat:m0"]), "STORED");
  assert.equal(post(store, "chat:m0", manifest["chat:m0"]), "REPLAY");
  assert.equal(post(store, "chat:m0", "different synthetic contents"), "REVIEW");
  assert.equal(file(store, "request-1"), "REVIEW");
  assert.equal(store.state.events["chat:m0"], manifest["chat:m0"]);
});

test("wrong first payload or unknown event blocks rather than being ignored", () => {
  const badPayload = new FakeAtomicStore();
  assert.equal(post(badPayload, "chat:m3", "wrong promise"), "REVIEW");
  assert.equal(post(badPayload, "chat:m3", manifest["chat:m3"]), "REVIEW");
  const unknown = new FakeAtomicStore();
  assert.equal(post(unknown, "chat:unknown", "synthetic"), "REVIEW");
  assert.equal(file(unknown, "request-1"), "REVIEW");
});

test("completed request replays without creating a second claim", () => {
  const store = new FakeAtomicStore();
  complete(store);
  assert.equal(file(store, "request-1"), "CREATED");
  const claim = structuredClone(store.state.claim);
  // Same-key retry also models a committed response whose acknowledgement was lost.
  assert.equal(file(store, "request-1"), "REPLAY");
  assert.deepEqual(store.state.claim, claim);
  assert.equal(file(store, "different-request"), "REVIEW");
  assert.deepEqual(store.state.claim, claim);
});

test("failure before fake commit leaves no partial claim", () => {
  const store = new FakeAtomicStore();
  complete(store);
  assert.throws(() => file(store, "request-1", true), /simulated rollback/);
  assert.equal(store.state.claim, null);
  assert.equal(file(store, "request-1"), "CREATED");
});

test("legacy claim is flagged for review, never silently reused or replaced", () => {
  const store = new FakeAtomicStore(true);
  complete(store);
  assert.equal(file(store, "request-1"), "REVIEW");
  assert.equal(store.state.claim, null);
  assert.equal(store.state.legacyClaim, true);
});

test("conflicting late evidence retains the snapshot but prevents an unqualified replay", () => {
  const store = new FakeAtomicStore();
  complete(store);
  file(store, "request-1");
  const claim = structuredClone(store.state.claim);
  assert.equal(post(store, "chat:m3", manifest["chat:m3"]), "REPLAY");
  assert.equal(post(store, "chat:late", "synthetic late line"), "REVIEW");
  assert.equal(file(store, "request-1"), "REVIEW");
  assert.deepEqual(store.state.claim, claim);
});

test("conflicting duplicate after a claim also quarantines without rewriting it", () => {
  for (const id of Object.keys(manifest)) {
    const store = new FakeAtomicStore();
    complete(store);
    file(store, "request-1");
    const claim = structuredClone(store.state.claim);
    assert.equal(post(store, id, "changed synthetic event"), "REVIEW");
    assert.equal(file(store, "request-1"), "REVIEW");
    assert.deepEqual(store.state.claim, claim);
  }
});

test("empty request key cannot file a completed scenario", () => {
  const store = new FakeAtomicStore();
  complete(store);
  assert.equal(file(store, ""), "REVIEW");
  assert.equal(store.state.claim, null);
});
