import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { Pool } from "pg";
import next from "next";
import { createSyntheticClaim } from "../claims/store";
import { getLocalDetectedIncident, getLocalHistoricalIncident, getLocalRadar } from "../traces/local-radar";
import { runProtectedDemo } from "../interactions/protected-engine";
import { DemoLimits } from "./limits";
import { recoverRequest } from "../traces/store";
import { createLocalBootstrapListener } from "./local-listener";
import { authenticateLocalOperator } from "./operator";
import { readLocalBenchmark, runLocalBenchmark } from "../evaluations/local-benchmark";
import { providerConfigFromEnv } from "../llm/provider";

/** Dedicated synthetic local database only: do not point this launcher at a shared database. */
async function main() {
  if (process.env.NODE_ENV !== "development" || process.env.INSURAI_LOCAL_DEMO_ENABLED !== "1") throw new Error("Local demo disabled");
  if (!process.stdout.isTTY) throw new Error("A private interactive terminal is required for setup");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Synthetic database is not configured");
  const target = new URL(url);
  const socket = target.searchParams.get("host");
  if (!["postgres:", "postgresql:"].includes(target.protocol) || target.hostname || target.username || target.password || target.pathname !== "/novacart_demo" || socket !== resolve("data/novacart-pg-socket") || target.searchParams.getAll("host").length !== 1 || target.searchParams.get("port") !== "55440" || [...target.searchParams.keys()].some((key) => key !== "host" && key !== "port") || target.searchParams.getAll("port").length !== 1) throw new Error("Expected dedicated local socket demo database");
  // The one-time setup code is the local operator credential. The long-lived
  // server token is generated internally and never crosses the browser boundary.
  const operatorToken = randomBytes(32).toString("hex");
  const env = { ...process.env, INSURAI_LOCAL_OPERATOR_TOKEN: operatorToken };
  const principal = authenticateLocalOperator(`Bearer ${operatorToken}`, env);
  if (!principal) throw new Error("Operator unavailable");
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
  let app: ReturnType<typeof next> | undefined;
  try {
    const organization = await pool.query("SELECT 1 FROM insurai_demo.organizations WHERE id = $1", [principal.organizationId]);
    if (organization.rowCount !== 1) throw new Error("Synthetic seed unavailable");
    const limits = new DemoLimits(Date.now, 10, 30);
    const port = process.env.INSURAI_LOCAL_PORT === undefined ? 4321 : Number(process.env.INSURAI_LOCAL_PORT);
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid local port");
    // Use a prebuilt Next app; this dedicated listener remains in explicitly opted-in
    // development mode and intercepts all mutations before Next can see them.
    app = next({ dev: false, hostname: "127.0.0.1", port });
    await app.prepare();
    const handle = app.getRequestHandler();
    const local = createLocalBootstrapListener(principal, env, (input) => runProtectedDemo(pool, limits, input.principal, input.operation, input.request, input.key), async (req, res) => { await handle(req, res); }, (owner, incident, key) => createSyntheticClaim(pool, owner, incident, key), { radar: (owner, origin, cursor) => getLocalRadar(pool, owner, origin, cursor), historical: (owner, id) => getLocalHistoricalIncident(pool, owner, id), detected: (owner, id) => getLocalDetectedIncident(pool, owner, id) }, (owner, operation, key, hash) => recoverRequest(pool, owner, operation, key, hash), { run: (owner, id) => runLocalBenchmark(pool, owner, providerConfigFromEnv(env), id, undefined, limits), read: (owner, id) => readLocalBenchmark(pool, owner, id) });
    await local.listen(port);
    // This one-time credential is intended for the terminal operator, not logs or URLs.
    process.stdout.write(`Local demo: http://127.0.0.1:${port}/local-demo/setup\nOne-time setup code (expires in five minutes): ${local.takeSetupCode()}\n`);
    const nextApp = app;
    const stop = () => { local.server.close(() => { void Promise.allSettled([pool.end(), nextApp.close()]).finally(() => { process.exitCode = 0; }); }); };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  } catch (error) { await Promise.allSettled([pool.end(), ...(app ? [app.close()] : [])]); throw error; }
}

main().catch(() => { console.error("Local demo could not start. Check the dedicated local database and configuration; no credentials are logged."); process.exitCode = 1; });
