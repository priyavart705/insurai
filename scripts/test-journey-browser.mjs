/** Browser regression against a disposable production server and synthetic SQLite database.
 * Requires Node 22+, a production build and Chrome (set CHROME_PATH if needed).
 * Does not touch the application database, provider, or hosted request storage.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const root = process.cwd();
const chrome = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
for (const file of [".next/BUILD_ID", "node_modules/next/dist/bin/next", "package.json", "next.config.ts", chrome]) {
  assert.ok(existsSync(path.resolve(root, file)), `Missing ${file}; build first or set CHROME_PATH.`);
}
const sandbox = mkdtempSync(path.join(process.env.INSURAI_TEST_TEMP_DIR || os.tmpdir(), "insurai-browser-test-"));
const processes = [];
let socket;
try {
  for (const dir of [".next", "node_modules", "public"]) symlinkSync(path.join(root, dir), path.join(sandbox, dir), "dir");
  for (const file of ["package.json", "next.config.ts"]) copyFileSync(path.join(root, file), path.join(sandbox, file));
  async function freePort() {
    return await new Promise((resolve, reject) => {
      const server = net.createServer();
      server.once("error", reject);
      server.listen(0, "127.0.0.1", () => {
        const port = server.address().port;
        server.close((error) => error ? reject(error) : resolve(port));
      });
    });
  }
  const port = await freePort();
  const debugPort = await freePort();
  const base = `http://127.0.0.1:${port}`;
  processes.push(spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(port)], { cwd: sandbox, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: "ignore" }));
  processes.push(spawn(chrome, ["--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(sandbox, "chrome")}`, "--no-first-run", "about:blank"], { stdio: "ignore" }));
  async function response(url, options) {
    for (let i = 0; i < 100; i++) {
      if (processes.some((child) => child.exitCode !== null)) throw new Error("Test server or browser exited early.");
      try { const result = await fetch(url, options); if (result.ok) return result; } catch { /* Starting. */ }
      await delay(100);
    }
    throw new Error(`Timed out waiting for ${url}`);
  }
  await response(`${base}/pain`);
  const target = await (await response(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: "PUT" })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let serial = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message)); else request.resolve(message.result);
  };
  function cdp(method, params = {}) {
    return new Promise((resolve, reject) => { const id = ++serial; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  }
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const original = window.fetch; window.fetch = function(input, init) { const url = typeof input === 'string' ? input : input.url; if (sessionStorage.getItem('test-fail-path') === new URL(url, location.href).pathname) return Promise.resolve(new Response('{}', {status: 503, headers: {'content-type':'application/json'}})); return original.call(this, input, init); }; })();` });
  async function evaluate(expression) {
    const result = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async function until(expression, label) {
    for (let i = 0; i < 150; i++) {
      try { if (await evaluate(expression)) return; } catch { /* Navigation replaces the execution context. */ }
      await delay(100);
    }
    const detail = await evaluate("({url: location.href, text: document.body.innerText.slice(-1200)})").catch(() => null);
    throw new Error(`Timed out: ${label} ${JSON.stringify(detail)}`);
  }
  async function navigate(route) {
    await cdp("Page.navigate", { url: base + route });
    await until(`location.href === ${JSON.stringify(base + route)} && document.readyState === 'complete'`, route);
  }
  const button = (label) => `Array.from(document.querySelectorAll('button')).find(e => e.textContent.trim() === ${JSON.stringify(label)} && e.offsetParent !== null)`;
  async function click(label) {
    await until(`${button(label)} && !${button(label)}.disabled`, `enabled ${label}`);
    await evaluate(`${button(label)}.click()`);
  }
  async function route(fragment) { await until(`location.href.includes(${JSON.stringify(fragment)})`, fragment); }

  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const page of ["/pain", "/bring", "/playground", "/journey/claim", "/install", "/business"]) {
    await navigate(page);
    await until("!!document.querySelector('nav')", `${page} navigation`);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), `${page} overflows at 390px`);
  }
  for (const page of ["/bring?step=2", "/playground"]) {
    await navigate(page);
    await until("document.body.textContent.includes('With InsurAI · fixed protected example')", `${page} comparison`);
    assert.ok(await evaluate("document.body.textContent.includes('not a measured before-and-after result')"), `${page} must label the example`);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), `${page} comparison overflows at 390px`);
  }
  await cdp("Emulation.clearDeviceMetricsOverride");
  await navigate("/pain");
  for (const [label, href] of [["Next scene", "step=2"], ["Next scene", "step=3"], ["Next scene", "/bring"], ["Next scene", "/bring?step=2"], ["Open live demo", "/playground"], ["Explore a separate claim simulation", "/journey/claim"], ["See the integration concept", "/install"], ["See the ACKO opportunity", "/business"], ["Replay the journey", "/pain"]]) {
    const find = `Array.from(document.querySelectorAll('a')).find(e => e.textContent.includes(${JSON.stringify(label)}) && e.offsetParent !== null)`;
    await until(`!!${find}`, label);
    await evaluate(`${find}.click()`);
    await route(href);
  }
  await navigate("/claims/new");
  await click("Check this claim");
  await route("/claims/clm_");
  await evaluate("history.back()");
  await route("/claims/new");
  await until("Array.from(document.querySelectorAll('button')).some(e => e.textContent.includes('Delivery question') && e.offsetParent !== null && !e.disabled)", "delivery case enabled");
  await evaluate("Array.from(document.querySelectorAll('button')).find(e => e.textContent.includes('Delivery question') && e.offsetParent !== null).click()");
  await click("Check this claim");
  await route("/claims/clm_");
  await evaluate("history.back()");
  await route("/claims/new");
  await until(`${button("Check this claim")} && !${button("Check this claim")}.disabled`, "claim ready on repeat return");
  await evaluate("sessionStorage.setItem('test-fail-path', '/api/claims')");
  await click("Check this claim");
  await until("document.body.textContent.includes('The check could not be completed')", "claim failure recovery");
  await evaluate("sessionStorage.removeItem('test-fail-path')");

  await navigate("/shop?tour=true");
  await click("Skip"); await route("step=2");
  await click("Next"); await route("step=3");
  await click("Place order"); await route("step=4");
  await click("Next"); await route("step=5");
  await until("document.body.textContent.includes('Review the simulated decision')", "tour reviews actual decision");
  for (const step of [6, 7, 8, 9, 10]) { await click("Next"); await route(`step=${step}`); }
  await until("!!document.querySelector('[aria-label=\"Replay the tour\"]')", "replay link");
  await evaluate("document.querySelector('[aria-label=\"Replay the tour\"]').click()");
  await until("location.pathname === '/shop' && !location.search.includes('step=') && document.body.textContent.includes('He is about to leave.')", "tour replay");
  await until(`${button("Place order")} && ${button("Place order")}.disabled`, "tour replay resets shop");

  await navigate("/shop");
  await click("Skip");
  await click("Place order");
  await click("Send this chat to ACKO");
  await route("/claims/clm_");
  await evaluate("history.back()");
  await route("/shop");
  await until(`${button("Send this chat to ACKO")} && !${button("Send this chat to ACKO")}.disabled`, "shop ready after return");
  await click("Send this chat to ACKO");
  await route("/claims/clm_");
  await evaluate("sessionStorage.setItem('test-fail-path', location.pathname.replace('/claims/', '/api/claims/'))");
  await navigate(new URL(await evaluate("location.href")).pathname);
  await until("document.body.textContent.includes('Could not load this claim')", "claim detail failure");
  await evaluate("sessionStorage.removeItem('test-fail-path')");
  await click("Try loading again");
  await until("document.body.textContent.includes('Simulated claim recommendation')", "claim detail retry");
  await navigate("/claims/not-a-real-claim");
  await until("document.body.textContent.includes('This claim is unavailable.')", "missing claim recovery");

  for (const [page, api, trigger, message] of [
    ["/cover", "/api/quotes", "Score this bot", "The score could not be loaded"],
    ["/book", "/api/book", null, "The book could not be loaded"],
    ["/connect", "/api/events", null, "The notes could not be loaded"],
  ]) {
    await evaluate(`sessionStorage.setItem('test-fail-path', ${JSON.stringify(api)})`);
    await navigate(page);
    if (trigger) await click(trigger);
    await until(`document.body.textContent.includes(${JSON.stringify(message)})`, `${page} failure`);
    await evaluate("sessionStorage.removeItem('test-fail-path')");
    await click(trigger || "Try again");
    await until(`!document.body.textContent.includes(${JSON.stringify(message)})`, `${page} retry`);
  }
  console.log("PASS: guided navigation and 390px width; claim back/reselect/failure and missing detail; shop repeat; full tour and replay; quote/book/feed failure and retry. Isolated synthetic data only.");
} finally {
  socket?.close();
  for (const child of processes) if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  await Promise.all(processes.map(async (child) => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    await Promise.race([new Promise((resolve) => child.once("exit", resolve)), delay(3000)]);
    if (child.exitCode === null && child.signalCode === null) { child.kill("SIGKILL"); await new Promise((resolve) => child.once("exit", resolve)); }
  }));
  rmSync(sandbox, { recursive: true, force: true });
}
