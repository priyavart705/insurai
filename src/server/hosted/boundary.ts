import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Pool } from "pg";

const cookieName = "insurai_hosted_session";
const lifetime = 4 * 60 * 60;
type Config = { origin: string; password: string; sessionKey: string; secure: boolean };

export function hostedConfig(env: Record<string, string | undefined> = process.env): Config {
  const origin = env.INSURAI_DEMO_ORIGIN;
  const password = env.INSURAI_DEMO_PASSWORD;
  const sessionKey = env.INSURAI_DEMO_SESSION_KEY;
  if (!origin || !password || Buffer.byteLength(password) < 24 || !sessionKey || Buffer.byteLength(sessionKey) < 32) throw new Error("Demo not configured");
  const url = new URL(origin);
  const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  if (url.origin !== origin || (url.protocol !== "https:" && !(local && url.protocol === "http:"))) throw new Error("Demo not configured");
  return { origin, password, sessionKey, secure: url.protocol === "https:" };
}

export function checkOrigin(request: Request, config: Config): boolean {
  return request.headers.get("origin") === config.origin && request.headers.get("x-insurai-request") === "1" && request.headers.get("content-type")?.toLowerCase().startsWith("application/json") === true;
}

const sign = (value: string, config: Config) => createHmac("sha256", config.sessionKey).update(value).digest("base64url");
const equal = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function createSession(config: Config, now = Date.now()): string {
  const body = `${Math.floor(now / 1000) + lifetime}.${randomBytes(24).toString("base64url")}`;
  return `${body}.${sign(body, config)}`;
}

export function sessionCookie(token: string, config: Config): string {
  return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/api/insurai/hosted; Max-Age=${lifetime}${config.secure ? "; Secure" : ""}`;
}

export function clearSessionCookie(config: Config): string {
  return `${cookieName}=; HttpOnly; SameSite=Strict; Path=/api/insurai/hosted; Max-Age=0${config.secure ? "; Secure" : ""}`;
}

export function hasSession(request: Request, config: Config, now = Date.now()): boolean {
  const cookies = (request.headers.get("cookie") ?? "").split(";").map((part) => part.trim());
  const values = cookies.filter((part) => part.startsWith(`${cookieName}=`));
  if (values.length !== 1) return false;
  const token = values[0].slice(cookieName.length + 1);
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d{10}$/.test(parts[0]) || !/^[A-Za-z0-9_-]{32}$/.test(parts[1]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[2])) return false;
  const expiry = Number(parts[0]);
  const seconds = Math.floor(now / 1000);
  return expiry > seconds && expiry <= seconds + lifetime && equal(parts[2], sign(`${parts[0]}.${parts[1]}`, config));
}

export function passwordMatches(input: unknown, config: Config): boolean {
  return typeof input === "string" && Buffer.byteLength(input) <= 1024 && equal(input, config.password);
}

/** Global, durable throttle: conservative by design, including successful logins. */
export async function allowLogin(pool: Pool): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(184730530)");
    const result = await client.query<{ count: string }>("SELECT count(*) FROM insurai_demo.hosted_login_attempts WHERE created_at > now() - interval '15 minutes'");
    if (Number(result.rows[0].count) >= 10) { await client.query("COMMIT"); return false; }
    await client.query("INSERT INTO insurai_demo.hosted_login_attempts DEFAULT VALUES");
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }
}

export async function readJson(request: Request, maxBytes = 16_384): Promise<unknown> {
  if (!request.body) throw new Error("Invalid body");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new Error("Body too large"); }
    chunks.push(part.value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function failure(status: number, code: string, message: string): Response {
  return json({ error: { code, message, retryable: false } }, status);
}
