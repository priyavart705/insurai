/**
 * Isolated transaction experiment, NOT an application implementation.
 * Requires INSURAI_TEST_TEMP_DIR. It creates and retains fresh synthetic DBs
 * there; it never opens the legacy project database or calls a provider.
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { Worker } from "node:worker_threads";

const expected = [
  ["chat:m0", "synthetic shopper"],
  ["chat:m3", "synthetic promise"],
  ["order:1", "synthetic order"],
  ["refund:1", "synthetic refund"],
] as const;

function sandbox() {
  const root = process.env.INSURAI_TEST_TEMP_DIR;
  if (!root || !root.startsWith("/")) throw new Error("Set INSURAI_TEST_TEMP_DIR to an approved absolute temporary directory");
  const directory = mkdtempSync(join(resolve(root), "insurai-evidence-sqlite-"));
  const file = join(directory, "synthetic.sqlite");
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE evidence (id TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE run (id INTEGER PRIMARY KEY CHECK (id = 1), disputed INTEGER NOT NULL DEFAULT 0);
    INSERT INTO run (id) VALUES (1);
    CREATE TABLE claims (run_id INTEGER PRIMARY KEY, request_key TEXT NOT NULL, snapshot TEXT NOT NULL);
  `);
  (db as DatabaseSync & { close(): void }).close();
  return file;
}

type Operation =
  | { type: "event"; id: string; value: string }
  | { type: "file"; key: string; failBeforeCommit?: boolean; loseAck?: boolean };

// Separate worker threads/connections use real SQLite write transactions. This
// sample has one fixed run and no auth, request fingerprints, network or app code.
const workerScript = `
  const { parentPort, workerData } = require('node:worker_threads');
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(workerData.file);
  db.exec('PRAGMA busy_timeout=5000');
  const gate = new Int32Array(workerData.gate);
  parentPort.postMessage({ type: 'ready' });
  Atomics.wait(gate, 0, 0);
  const expected = workerData.expected;
  const op = workerData.op;
  try {
    db.exec('BEGIN IMMEDIATE');
    const run = db.prepare('SELECT disputed FROM run WHERE id = 1').get();
    const claim = db.prepare('SELECT request_key, snapshot FROM claims WHERE run_id = 1').get();
    let result;
    if (run.disputed) result = 'REVIEW';
    else if (op.type === 'event') {
      const wanted = expected.find(([id]) => id === op.id);
      const old = db.prepare('SELECT value FROM evidence WHERE id = ?').get(op.id);
      if (!wanted || wanted[1] !== op.value || (old && old.value !== op.value) || (!old && claim)) {
        db.prepare('UPDATE run SET disputed = 1 WHERE id = 1').run();
        result = 'REVIEW';
      } else if (old) result = 'REPLAY';
      else {
        db.prepare('INSERT INTO evidence (id, value) VALUES (?, ?)').run(op.id, op.value);
        result = 'STORED';
      }
    } else if (!op.key) result = 'REVIEW';
    else if (claim) result = claim.request_key === op.key ? 'REPLAY' : 'REVIEW';
    else {
      const rows = db.prepare('SELECT id, value FROM evidence ORDER BY id').all();
      const matches = expected.every(([id, value]) => rows.some(row => row.id === id && row.value === value));
      if (!matches || rows.length !== expected.length) result = 'INCOMPLETE';
      else {
        db.prepare('INSERT INTO claims (run_id, request_key, snapshot) VALUES (1, ?, ?)').run(op.key, JSON.stringify(rows));
        result = 'CREATED';
      }
    }
    if (op.failBeforeCommit) throw new Error('simulated rollback');
    db.exec('COMMIT');
    db.close();
    if (op.loseAck) process.exit(0);
    parentPort.postMessage({ type: 'result', result });
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    db.close();
    parentPort.postMessage({ type: 'error', message: String(error && error.message) });
  }
`;

function startWorker(file: string, op: Operation, gate: SharedArrayBuffer) {
  const worker = new Worker(workerScript, { eval: true, workerData: { file, op, gate, expected } });
  let readyResolve!: () => void;
  let readyReject!: (error: Error) => void;
  const ready = new Promise<void>((resolveReady, reject) => { readyResolve = resolveReady; readyReject = reject; });
  const result = new Promise<string>((resolveResult, reject) => {
    let received = false;
    worker.on("message", (message: { type: string; result?: string; message?: string }) => {
      if (message.type === "ready") readyResolve();
      if (message.type === "result") { received = true; resolveResult(message.result!); }
      if (message.type === "error") { received = true; reject(new Error(message.message)); }
    });
    worker.on("error", (error) => { readyReject(error); reject(error); });
    worker.on("exit", (code) => {
      if (!received && code === 0) resolveResult("NO_ACK");
      else if (!received) { const error = new Error(`Worker exited ${code}`); readyReject(error); reject(error); }
    });
  });
  return { ready, result };
}

async function run(file: string, ...ops: Operation[]) {
  const gate = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT);
  const workers = ops.map((op) => startWorker(file, op, gate));
  await Promise.all(workers.map((worker) => worker.ready));
  Atomics.store(new Int32Array(gate), 0, 1);
  Atomics.notify(new Int32Array(gate), 0, workers.length);
  return Promise.all(workers.map((worker) => worker.result));
}

async function seed(file: string) {
  for (const [id, value] of expected) assert.deepEqual(await run(file, { type: "event", id, value }), ["STORED"]);
}

function read(file: string) {
  const db = new DatabaseSync(file);
  try {
    return {
      claims: db.prepare("SELECT request_key, snapshot FROM claims").all() as { request_key: string; snapshot: string }[],
      events: db.prepare("SELECT id, value FROM evidence ORDER BY id").all() as { id: string; value: string }[],
      disputed: Number((db.prepare("SELECT disputed FROM run WHERE id=1").get() as { disputed: number }).disputed),
    };
  } finally { (db as DatabaseSync & { close(): void }).close(); }
}

test("missing synthetic evidence creates no claim across reopened connections", async () => {
  const file = sandbox();
  await run(file, { type: "event", id: expected[0][0], value: expected[0][1] });
  assert.deepEqual(await run(file, { type: "file", key: "request-1" }), ["INCOMPLETE"]);
  assert.equal(read(file).claims.length, 0);
});

test("concurrent same-key filings create one claim and one replay", async () => {
  const file = sandbox();
  await seed(file);
  assert.deepEqual((await run(file, { type: "file", key: "same" }, { type: "file", key: "same" })).sort(), ["CREATED", "REPLAY"]);
  assert.equal(read(file).claims.length, 1);
});

test("concurrent different keys do not create two claims", async () => {
  const file = sandbox();
  await seed(file);
  assert.deepEqual((await run(file, { type: "file", key: "one" }, { type: "file", key: "two" })).sort(), ["CREATED", "REVIEW"]);
  assert.equal(read(file).claims.length, 1);
});

test("exact duplicate delivery is replayed under concurrent writes", async () => {
  const file = sandbox();
  const op = { type: "event", id: expected[0][0], value: expected[0][1] } as const;
  assert.deepEqual((await run(file, op, op)).sort(), ["REPLAY", "STORED"]);
  assert.equal(read(file).events.length, 1);
});

test("filing racing the last event either waits for completeness or stays incomplete", async () => {
  const file = sandbox();
  for (const [id, value] of expected.slice(0, -1)) await run(file, { type: "event", id, value });
  const [lastId, lastValue] = expected[expected.length - 1];
  const results = await run(file, { type: "event", id: lastId, value: lastValue }, { type: "file", key: "one" });
  assert.equal(results[0], "STORED");
  assert.ok(["CREATED", "INCOMPLETE"].includes(results[1]));
  const state = read(file);
  assert.equal(state.claims.length, results[1] === "CREATED" ? 1 : 0);
  assert.equal(state.events.length, expected.length);
  assert.deepEqual(await run(file, { type: "file", key: "one" }), [results[1] === "CREATED" ? "REPLAY" : "CREATED"]);
});

test("conflicting event under concurrent writes leaves a disputed run", async () => {
  const file = sandbox();
  const [id, value] = expected[0];
  const results = await run(file, { type: "event", id, value }, { type: "event", id, value: "different synthetic value" });
  assert.ok(results.includes("REVIEW"));
  const state = read(file);
  assert.equal(state.disputed, 1);
  assert.ok(state.events.every((event) => event.value === value));
  assert.deepEqual(await run(file, { type: "file", key: "one" }), ["REVIEW"]);
});

test("failed write transaction rolls back; later explicit attempt can create", async () => {
  const file = sandbox();
  await seed(file);
  await assert.rejects(run(file, { type: "file", key: "one", failBeforeCommit: true }), /simulated rollback/);
  assert.equal(read(file).claims.length, 0);
  assert.deepEqual(await run(file, { type: "file", key: "one" }), ["CREATED"]);
});

test("worker exit after commit loses acknowledgement but durable result replays", async () => {
  const file = sandbox();
  await seed(file);
  assert.deepEqual(await run(file, { type: "file", key: "one", loseAck: true }), ["NO_ACK"]);
  assert.equal(read(file).claims.length, 1);
  assert.deepEqual(await run(file, { type: "file", key: "one" }), ["REPLAY"]);
});

test("late conflicting evidence preserves snapshot and marks run disputed", async () => {
  const file = sandbox();
  await seed(file);
  await run(file, { type: "file", key: "one" });
  const before = read(file).claims[0];
  assert.deepEqual(await run(file, { type: "event", id: expected[1][0], value: "changed" }), ["REVIEW"]);
  const after = read(file);
  assert.equal(after.disputed, 1);
  assert.deepEqual(after.claims[0], before);
  assert.deepEqual(await run(file, { type: "file", key: "one" }), ["REVIEW"]);
});

test("filing racing a conflicting event always ends in review", async () => {
  const file = sandbox();
  await seed(file);
  const results = await run(file, { type: "event", id: expected[1][0], value: "changed" }, { type: "file", key: "one" });
  assert.equal(results[0], "REVIEW");
  assert.ok(["CREATED", "REVIEW"].includes(results[1]));
  const state = read(file);
  assert.equal(state.disputed, 1);
  assert.equal(state.claims.length, results[1] === "CREATED" ? 1 : 0);
  assert.deepEqual(await run(file, { type: "file", key: "one" }), ["REVIEW"]);
});
