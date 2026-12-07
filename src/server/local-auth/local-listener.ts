import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { parseProtectedBrowserRequest, type BrowserRequestResult } from "../interactions/browser-request";
import type { ProtectedEngineResult } from "../interactions/protected-engine";
import { LocalBrowserSessions, localSessionCookie } from "./browser-session";
import { DemoLimits } from "./limits";
import type { LocalOperator } from "./operator";
import { localDemoPage } from "./local-demo-page";
import { authorizeLocalMutation, readBoundedJson } from "./browser-boundary";
import type { createSyntheticClaim } from "../claims/store";
import type { getLocalDetectedIncident, getLocalHistoricalIncident, getLocalRadar } from "../traces/local-radar";
import type { Origin } from "../../contracts/interaction";
import { measureRefundDiagnostic } from "../guardrails/refund-evaluation";
import { validateInteraction } from "../interactions/validate";
import { isDemoQuestion, isFinalSaleRefundQuestion } from "../guardrails/demo-shield";
import { requestHash, type RecoveryResult } from "../traces/store";
import type { readLocalBenchmark, runLocalBenchmark } from "../evaluations/local-benchmark";

/**
 * Standalone loopback prototype, not the Next app. Only an owning process may
 * supply the protected engine after authenticating its server-side principal.
 * Never put this listener behind a proxy or use it as a production server.
 */
type ValidBrowserRequest = Extract<BrowserRequestResult, { ok: true }>;
type InteractionHandler = (request: ValidBrowserRequest) => Promise<ProtectedEngineResult>;
type PageHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;
type ClaimHandler = (principal: LocalOperator, incidentId: string, key: string) => ReturnType<typeof createSyntheticClaim>;
type ReadHandlers = { radar: (principal: LocalOperator, origin: Origin, cursor?: string) => ReturnType<typeof getLocalRadar>; historical: (principal: LocalOperator, id: string) => ReturnType<typeof getLocalHistoricalIncident>; detected?: (principal: LocalOperator, id: string) => ReturnType<typeof getLocalDetectedIncident> };
type RecoveryHandler = (principal: LocalOperator, operation: "chat" | "search", key: string, hash: string) => Promise<RecoveryResult>;
type BenchmarkHandlers = { run: (principal: LocalOperator, id: string) => ReturnType<typeof runLocalBenchmark>; read: (principal: LocalOperator, id: string) => ReturnType<typeof readLocalBenchmark> };
export function createLocalBootstrapListener(principal: LocalOperator, env: Record<string, string | undefined> = process.env, interaction?: InteractionHandler, pageHandler?: PageHandler, claimHandler?: ClaimHandler, reads?: ReadHandlers, recovery?: RecoveryHandler, benchmark?: BenchmarkHandlers) {
  if (env.NODE_ENV !== "development" || env.INSURAI_LOCAL_DEMO_ENABLED !== "1") throw new Error("Local demo disabled");
  const sessions = new LocalBrowserSessions(Date.now, 30 * 60_000, 8, env);
  let setupCode: string | null = randomBytes(32).toString("base64url");
  let expected: Buffer | null = createHash("sha256").update(setupCode).digest();
  const takeSetupCode = () => { if (!setupCode) throw new Error("Setup code unavailable"); const code = setupCode; setupCode = null; return code; };
  const expiresAt = Date.now() + 5 * 60_000;
  let used = false;
  const attempts = new DemoLimits(Date.now, 5, 1);
  const transport = new DemoLimits(Date.now, 30, 1);
  const readLimits = new DemoLimits(Date.now, 120, 1);
  // Independent local cap for billable benchmark runs. Not a distributed limit.
  const benchmarkLimits = new DemoLimits(Date.now, 2, 3);

  const json = (res: ServerResponse, status: number, value: unknown) => {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    res.end(JSON.stringify(value));
  };
  const bad = (res: ServerResponse) => json(res, 403, { error: "Setup unavailable" });
  async function handle(req: IncomingMessage, res: ServerResponse) {
    const address = server.address();
    if (!address || typeof address === "string" || address.address !== "127.0.0.1" || req.socket.remoteAddress !== "127.0.0.1" || req.socket.localAddress !== "127.0.0.1" || req.socket.localPort !== address.port) return bad(res);
    const origin = `http://127.0.0.1:${address.port}`;
    const singleHeaders = ["host", "origin", "sec-fetch-site", "content-type", "content-length", "transfer-encoding", "cookie", "x-insurai-csrf", "idempotency-key", "authorization"];
    if (singleHeaders.some((name) => req.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === name).length > 1)) return bad(res);
    if (env.NODE_ENV !== "development" || env.INSURAI_LOCAL_DEMO_ENABLED !== "1" || req.headers.host !== `127.0.0.1:${address.port}` || Object.keys(req.headers).some((key) => key === "forwarded" || key === "x-real-ip" || key.startsWith("x-forwarded-") || key.startsWith("x-original-"))) { res.shouldKeepAlive = false; return bad(res); }
    if (interaction && (req.url === "/api/insurai/chat" || req.url === "/api/insurai/search")) {
      // Denials must not leave an unread request body on a reusable connection.
      res.shouldKeepAlive = false;
      if (!transport.allowRequest() || req.method !== "POST") return json(res, 403, { error: { code: "DENIED", message: "Request unavailable.", retryable: false } });
      const headers = new Headers();
      for (let index = 0; index < req.rawHeaders.length; index += 2) headers.append(req.rawHeaders[index], req.rawHeaders[index + 1]);
      const webRequest = new Request(`${origin}${req.url}`, { method: "POST", headers, body: Readable.toWeb(req) as ReadableStream<Uint8Array>, duplex: "half" } as RequestInit);
      const deadline = setTimeout(() => req.destroy(), 10_000);
      let parsed: BrowserRequestResult;
      try { parsed = await parseProtectedBrowserRequest(webRequest, { peerAddress: req.socket.remoteAddress ?? "", localAddress: req.socket.localAddress ?? "", localPort: req.socket.localPort ?? 0 }, sessions, address.port); }
      finally { clearTimeout(deadline); }
      if (!parsed.ok) return json(res, parsed.reason === "DENIED" ? 403 : 400, { error: { code: parsed.reason, message: "Request unavailable.", retryable: false } });
      const result = await interaction(parsed);
      if (result.status === "COMPLETED") return json(res, 200, result.response);
      const status = result.status === "PENDING" || result.status === "CONFLICT" ? 409 : result.status === "LIMITED" ? 429 : result.status === "FAILED" ? 503 : 400;
      const message = result.status === "PENDING" ? "This request is pending; do not submit a new request key automatically." : result.status === "CONFLICT" ? "This request key is already bound to different input." : result.status === "UNSUPPORTED" ? "Only the four listed synthetic questions are supported." : "Request unavailable. An existing request may still be pending.";
      return json(res, status, { error: { code: result.status, message, retryable: false } });
    }
    if (claimHandler && req.url === "/api/insurai/claims") {
      res.shouldKeepAlive = false;
      if (!transport.allowRequest() || req.method !== "POST") return bad(res);
      const headers = new Headers();
      for (let index = 0; index < req.rawHeaders.length; index += 2) headers.append(req.rawHeaders[index], req.rawHeaders[index + 1]);
      const request = new Request(`${origin}${req.url}`, { method: "POST", headers, body: Readable.toWeb(req) as ReadableStream<Uint8Array>, duplex: "half" } as RequestInit);
      const authenticated = authorizeLocalMutation(request, { peerAddress: req.socket.remoteAddress ?? "", localAddress: req.socket.localAddress ?? "", localPort: req.socket.localPort ?? 0 }, sessions, address.port, ["/api/insurai/claims"]);
      const key = headers.get("idempotency-key");
      if (!authenticated || !key || !/^[A-Za-z0-9._~-]{1,128}$/.test(key)) return bad(res);
      const deadline = setTimeout(() => req.destroy(), 10_000);
      let body: unknown;
      try { body = await readBoundedJson(request, 512); }
      finally { clearTimeout(deadline); }
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 || !("incidentId" in body) || typeof body.incidentId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.incidentId)) return bad(res);
      const result = await claimHandler(authenticated, body.incidentId, key);
      if (result.status === "COMPLETED") return json(res, 200, result.claim);
      return json(res, result.status === "CONFLICT" ? 409 : 404, { error: { code: result.status, message: "Historical synthetic claim unavailable.", retryable: false } });
    }
    if ((reads || recovery || benchmark) && (req.url === "/api/insurai/local/radar" || req.url === "/api/insurai/local/historical" || req.url === "/api/insurai/local/detected" || req.url === "/api/insurai/local/refund-diagnostic" || req.url === "/api/insurai/local/request-status" || req.url === "/api/insurai/local/benchmark-run" || req.url === "/api/insurai/local/benchmark-read")) {
      res.shouldKeepAlive = false;
      if (!readLimits.allowRequest() || req.method !== "POST") return bad(res);
      const headers = new Headers();
      for (let i = 0; i < req.rawHeaders.length; i += 2) headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
      const request = new Request(`${origin}${req.url}`, { method: "POST", headers, body: Readable.toWeb(req) as ReadableStream<Uint8Array>, duplex: "half" } as RequestInit);
      const owner = authorizeLocalMutation(request, { peerAddress: req.socket.remoteAddress ?? "", localAddress: req.socket.localAddress ?? "", localPort: req.socket.localPort ?? 0 }, sessions, address.port, ["/api/insurai/local/radar", "/api/insurai/local/historical", "/api/insurai/local/detected", "/api/insurai/local/refund-diagnostic", "/api/insurai/local/request-status", "/api/insurai/local/benchmark-run", "/api/insurai/local/benchmark-read"]);
      if (!owner) return bad(res);
      const deadline = setTimeout(() => req.destroy(), 10_000);
      let body: unknown;
      try { body = await readBoundedJson(request, req.url === "/api/insurai/local/request-status" ? 8192 : 512); } finally { clearTimeout(deadline); }
      if (!body || typeof body !== "object" || Array.isArray(body)) return bad(res);
      if (req.url === "/api/insurai/local/benchmark-run" || req.url === "/api/insurai/local/benchmark-read") {
        if (!benchmark || Object.keys(body).length !== 1 || !("runId" in body) || typeof body.runId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.runId)) return bad(res);
        if (req.url === "/api/insurai/local/benchmark-read") return json(res, 200, await benchmark.read(owner, body.runId));
        if (headers.get("idempotency-key") !== body.runId || !benchmarkLimits.allowRequest()) return bad(res);
        const release = benchmarkLimits.beginProviderCall();
        if (!release) return json(res, 429, { error: { code: "LIMITED", message: "Benchmark limit reached; read the original run ID.", retryable: false } });
        try {
          const outcome = await benchmark.run(owner, body.runId);
          if (outcome.rows.some((row) => row.state === "CONFLICT")) return json(res, 409, { error: { code: "CONFLICT", message: "Run ID is bound to a different configuration. Read the saved run; do not reuse the ID.", retryable: false } });
          return json(res, 200, await benchmark.read(owner, body.runId));
        }
        finally { release(); }
      }
      if (req.url === "/api/insurai/local/request-status") {
        if (!recovery || !("channel" in body) || (body.channel !== "CHAT" && body.channel !== "SEARCH")) return bad(res);
        const operation = body.channel === "SEARCH" ? "search" : "chat";
        const checked = validateInteraction(body, operation, headers.get("idempotency-key"), { demoModes: false, faultInjection: true });
        if (!checked.ok || checked.request.generationMode !== "RAG" || checked.request.protectionMode !== "ENFORCE" || checked.request.sessionId !== undefined || !isDemoQuestion(checked.request.messages, checked.request.orderId) || (checked.request.faultScenarioId && !isFinalSaleRefundQuestion(checked.request.messages, checked.request.orderId))) return bad(res);
        const result = await recovery(owner, operation, checked.key, requestHash(checked.canonicalRequest));
        return json(res, 200, { status: result.status });
      }
      if (!reads) return bad(res);
      if (req.url === "/api/insurai/local/refund-diagnostic") {
        if (Object.keys(body).length !== 0) return bad(res);
        return json(res, 200, measureRefundDiagnostic());
      }
      if (req.url === "/api/insurai/local/radar") {
        if (Object.keys(body).some((k) => k !== "origin" && k !== "cursor") || !("origin" in body) || typeof body.origin !== "string" || !["LIVE", "FAULT_INJECTION", "SEEDED_HISTORICAL", "BENCHMARK"].includes(body.origin) || ("cursor" in body && (typeof body.cursor !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.cursor)))) return bad(res);
        return json(res, 200, await reads.radar(owner, body.origin as Origin, "cursor" in body ? body.cursor as string : undefined));
      }
      if (Object.keys(body).length !== 1 || !("id" in body) || typeof body.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id)) return bad(res);
      if (req.url === "/api/insurai/local/detected") {
        const detail = await reads.detected?.(owner, body.id);
        return detail ? json(res, 200, detail) : json(res, 404, { error: { code: "NOT_FOUND", message: "Detected incident evidence unavailable.", retryable: false } });
      }
      const result = await reads.historical(owner, body.id);
      return result ? json(res, 200, result) : json(res, 404, { error: { code: "NOT_FOUND", message: "Historical evidence unavailable.", retryable: false } });
    }
    if (req.method === "GET" && req.url === "/local-demo/setup") {
      const nonce = randomBytes(18).toString("base64");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; style-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` });
      res.end(interaction ? localDemoPage(nonce) : `<!doctype html><html lang="en"><meta charset="utf-8"><title>Local synthetic demo setup</title><h1>Local synthetic demo setup</h1><p>Prototype has no interaction engine attached.</p></html>`);
      return;
    }
    // The optional Next handler is only for safe read-only page/assets requests.
    // No legacy API mutation, Next server action, proxying or alternate protected
    // API can bypass the real-socket gate above through this path.
    const pageUrl = req.url ?? "";
    const pathname = pageUrl.split("?", 1)[0];
    const unsafePath = !pageUrl.startsWith("/") || pageUrl.startsWith("//") || /[%\\#\x00-\x20\x7f]/.test(pathname) || pathname.split("/").some((part) => part === "." || part === "..");
    if (pageHandler && !unsafePath && ["GET", "HEAD"].includes(req.method ?? "") && req.headers["next-action"] === undefined && (pathname === "/" || pathname === "/pain" || pathname === "/playground" || pathname === "/radar" || pathname === "/insurance" || pathname === "/evaluations" || pathname.startsWith("/_next/static/"))) {
      res.setHeader("cache-control", "no-store");
      res.setHeader("x-content-type-options", "nosniff");
      res.setHeader("referrer-policy", "no-referrer");
      await pageHandler(req, res);
      return;
    }
    if (req.method !== "POST" || req.url !== "/local-demo/bootstrap" || req.headers.origin !== origin || req.headers["sec-fetch-site"] !== "same-origin" || req.headers["content-type"] !== "application/json" || req.headers["content-encoding"] !== undefined || req.headers.authorization !== undefined || !attempts.allowRequest() || used || Date.now() >= expiresAt) { res.shouldKeepAlive = false; return bad(res); }
    if (req.headers["content-length"] !== undefined && (!/^(0|[1-9][0-9]*)$/.test(req.headers["content-length"]) || Number(req.headers["content-length"]) > 512)) return bad(res);
    let length = 0;
    const chunks: Buffer[] = [];
    const deadline = setTimeout(() => req.destroy(), 10_000);
    try {
      for await (const chunk of req) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        length += bytes.length;
        if (length > 512) { req.destroy(); return; }
        chunks.push(bytes);
      }
      const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 || !("code" in body) || typeof body.code !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.code)) return bad(res);
      const supplied = createHash("sha256").update(body.code).digest();
      if (!expected || !timingSafeEqual(expected, supplied) || used || Date.now() >= expiresAt) return bad(res);
      used = true;
      expected.fill(0);
      expected = null;
      const credentials = sessions.issue(principal);
      res.setHeader("set-cookie", localSessionCookie(credentials.session));
      json(res, 200, { csrf: credentials.csrf });
    } catch {
      if (!res.headersSent && !res.destroyed) bad(res);
    } finally { clearTimeout(deadline); }
  }
  const server = createServer({ maxHeaderSize: 8192 }, (req, res) => { void handle(req, res).catch(() => { if (!res.headersSent && !res.destroyed) bad(res); else res.destroy(); }); });
  server.headersTimeout = 5_000;
  server.requestTimeout = 10_000;
  server.keepAliveTimeout = 2_000;
  server.setTimeout(45_000, (socket) => socket.destroy());
  server.on("checkContinue", (_req, res) => { res.shouldKeepAlive = false; bad(res); });
  server.on("upgrade", (_req, socket) => socket.destroy());
  server.maxConnections = 16;
  return { server, sessions, takeSetupCode, listen: (port: number) => new Promise<void>((resolve, reject) => {
    if (!Number.isInteger(port) || port < 0 || port > 65535) return reject(new Error("Invalid port"));
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => { server.removeListener("error", reject); resolve(); });
  }) };
}
