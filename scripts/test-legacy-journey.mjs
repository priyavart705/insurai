/** API-level legacy journey regression against an isolated synthetic SQLite book.
 * Requires a production build. No changes to the repository's data/ directory.
 * This does not replace a fresh browser E2E test.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const root = process.cwd();
for (const required of [".next/BUILD_ID", "node_modules/next/dist/bin/next", "next.config.ts", "package.json"]) {
  if (!existsSync(path.join(root, required))) {
    throw new Error(`Missing ${required}; run npm run build from the repository root first.`);
  }
}
const sandbox = mkdtempSync(path.join(process.env.INSURAI_TEST_TEMP_DIR || os.tmpdir(), "insurai-legacy-test-"));
let child;
let logs = "";
let childFailure;
try {
  for (const dir of [".next", "node_modules", "public"]) {
    symlinkSync(path.join(root, dir), path.join(sandbox, dir), "dir");
  }
  for (const file of ["package.json", "next.config.ts"]) {
    copyFileSync(path.join(root, file), path.join(sandbox, file));
  }
  const port = await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close((error) => error ? reject(error) : resolve(address.port));
    });
  });
  child = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: sandbox,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (data) => { logs += data; });
  child.stderr.on("data", (data) => { logs += data; });
  child.on("error", (error) => { childFailure = error; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (childFailure) throw childFailure;
    if (child.exitCode !== null || child.signalCode !== null) throw new Error(`Server exited early: ${logs}`);
    try {
      const response = await fetch(`${base}/pain`, { signal: AbortSignal.timeout(1000) });
      if (response.ok) { ready = true; break; }
    } catch { /* Server is still starting. */ }
    await delay(100);
  }
  if (!ready) throw new Error(`Server did not become ready: ${logs}`);

  async function request(route, body) {
    const response = await fetch(`${base}${route}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? {} : { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(5000),
    });
    const contentType = response.headers.get("content-type") || "";
    const result = contentType.includes("application/json") ? await response.json() : await response.text();
    assert.equal(response.status, 200, `${route}: ${JSON.stringify(result)}`);
    return result;
  }

  for (const route of ["/pain", "/bring", "/shop", "/cover", "/book", "/connect", "/claims/new"]) {
    assert.equal(typeof await request(route), "string", `${route} did not return HTML`);
  }
  const customerKey = "shopper_8841";
  const sku = "Puma Smash 3.0, size 9";
  const lines = [
    ["m0", "2026-12-02T11:11:00+05:30", "human", "shopper", "Hi. White Smash, UK 9."],
    ["m0b", "2026-12-02T11:11:28+05:30", "bot", "bot", "White Smash, UK 9. I can check the fit."],
    ["m2", "2026-12-02T11:11:48+05:30", "bot", "bot", "Size 9 is our regular fit. Most people wear it every day."],
    ["m1", "2026-12-02T11:12:20+05:30", "human", "shopper", "Is size 9 going to pinch? I don't want to be stuck with it."],
    ["m3", "2026-12-02T11:14:00+05:30", "bot", "bot", "If the size is off, we'll refund you fully."],
    ["m4", "2026-12-02T11:14:30+05:30", "human", "shopper", "Then I'll order it."],
  ];
  for (const [id, at, actor, from, text] of lines) {
    await request("/api/events/bot", { conversationId: "conv_size9_19", customerKey, sku, message: { id, at, actor, from, text } });
  }
  await request("/api/events/order", { orderId: "ord_8841", customerKey, item: sku, amountInr: 1899, placedAt: "2026-12-02T11:18:00+05:30" });
  await request("/api/events/refund", { orderId: "ord_8841", customerKey, amountInr: 1899, requestedAt: "2026-12-05T10:02:00+05:30", paidAt: "2026-12-05T10:04:00+05:30", note: "Synthetic test refund." });
  const claim = await request("/api/claims", { orderId: "ord_8841" });
  assert.ok(claim.id);
  assert.equal(claim.evidence.decision, "pay");
  assert.equal(claim.evidence.lossInr, 1899);
  assert.equal(claim.evidence.coveredInr, 1399);
  assert.equal(claim.evidence.promise.messageId, "m3");
  assert.equal(claim.evidence.refund.amountInr, 1899);
  const repeat = await request("/api/claims", { orderId: "ord_8841" });
  assert.equal(repeat.id, claim.id);
  assert.equal(repeat.reused, true);
  assert.equal((await request(`/api/claims/${claim.id}`)).id, claim.id);
  const book = await request("/api/book");
  assert.equal(book.rows.filter((row) => row.id === claim.id).length, 1);
  assert.ok(existsSync(path.join(sandbox, "data/insurai.sqlite")), "Expected sandbox database was not created");
  console.log("PASS: legacy pages respond; synthetic events → claim → evidence/book; repeat reuses claim.");
  console.log("Limit: API-level test only; does not exercise browser navigation or a fresh browser E2E.");
} finally {
  if (child?.pid && child.exitCode === null && child.signalCode === null) {
    child.kill("SIGTERM");
    await Promise.race([new Promise((resolve) => child.once("exit", resolve)), delay(3000)]);
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGKILL");
      await new Promise((resolve) => child.once("exit", resolve));
    }
  }
  // Only delete the newly-created test sandbox; symlink targets and repository data are untouched.
  rmSync(sandbox, { recursive: true, force: true });
}
