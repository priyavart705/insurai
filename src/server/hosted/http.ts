import { getPool } from "../db/postgres";
import { allowLogin, checkOrigin, clearSessionCookie, createSession, failure, hasSession, hostedConfig, json, passwordMatches, readJson, sessionCookie } from "./boundary";
import { runHosted, validateHosted } from "./engine";

export async function hostedHttp(request: Request, action: "login" | "logout" | "interact"): Promise<Response> {
  try {
    const config = hostedConfig();
    if (!checkOrigin(request, config)) return failure(403, "FORBIDDEN", "Request origin or headers are not allowed.");
    if (action === "logout") return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(config) });
    if (action === "login") {
      if (!await allowLogin(getPool())) return failure(429, "LIMITED", "Too many sign-in attempts. Please wait 15 minutes.");
      let body: unknown;
      try { body = await readJson(request, 2048); } catch { return failure(400, "INVALID", "Invalid sign-in request."); }
      const candidate = body && typeof body === "object" && !Array.isArray(body) && Object.keys(body).length === 1 && "password" in body ? body.password : null;
      if (!passwordMatches(candidate, config)) return failure(401, "UNAUTHORIZED", "Incorrect demo password.");
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(createSession(config), config) });
    }
    if (!hasSession(request, config)) return failure(401, "UNAUTHORIZED", "Sign in to use the synthetic demo.");
    let body: unknown;
    try { body = await readJson(request); } catch { return failure(400, "INVALID", "Invalid or oversized request."); }
    const checked = validateHosted(body, request.headers.get("idempotency-key"));
    if (!checked) return failure(400, "INVALID", "Invalid question, mode or request key.");
    const result = await runHosted(getPool(), checked.input, checked.key);
    if (result.status === "COMPLETED") return json(result.response);
    if (result.status === "CONFLICT") return failure(409, "CONFLICT", "This request key belongs to different input.");
    if (result.status === "PENDING") return failure(409, "PENDING", "The original request is still unresolved. Do not start it again.");
    if (result.status === "LIMITED") return failure(429, "LIMITED", "Demo call limit reached or another call is in progress. No model call was made for this request.");
    return failure(503, "UNAVAILABLE", "The request could not be completed. Its outcome may be uncertain; keep the original request key.");
  } catch {
    return failure(503, "UNAVAILABLE", "The demo is not configured or its database is unavailable.");
  }
}
