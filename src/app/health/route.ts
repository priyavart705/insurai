import { connection } from "next/server";
import { databaseReachable } from "@/server/db/postgres";
import { providerConfigFromEnv } from "@/server/llm/provider";

export async function GET() {
  await connection();
  let provider: "NOT_CONFIGURED" | "CONFIGURED_UNVERIFIED" = "NOT_CONFIGURED";
  try {
    providerConfigFromEnv();
    provider = "CONFIGURED_UNVERIFIED";
  } catch {
    // Never expose configuration details or secrets.
  }
  const database = await databaseReachable() ? "REACHABLE" : "UNAVAILABLE";
  return Response.json({ application: "OK", database, provider }, {
    status: database === "REACHABLE" && provider === "CONFIGURED_UNVERIFIED" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
