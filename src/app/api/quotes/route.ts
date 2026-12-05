import { connection } from "next/server";
import { BOT_RULES, FROZEN_POLICY } from "@/engine/cases";
import { scoreBot } from "@/engine/decide";
import { getQuote, saveQuote } from "@/db/store";

export async function GET() {
  await connection();
  const quote = getQuote();
  if (!quote) return Response.json({ error: "Missing quote" }, { status: 404 });
  return Response.json(shape(quote));
}

export async function POST() {
  const scored = scoreBot(FROZEN_POLICY, BOT_RULES);
  const saved = saveQuote({
    grade: scored.grade,
    plan: scored.plan,
    premiumInr: scored.premiumInr,
    incidentCapInr: scored.incidentCapInr,
    aggregateInr: scored.aggregateInr,
    findings: scored.findings,
    policyText: FROZEN_POLICY,
    botRules: BOT_RULES,
  });
  return Response.json(shape(saved!));
}

function shape(quote: NonNullable<ReturnType<typeof getQuote>>) {
  return {
    id: quote.id,
    merchant: "Puma",
    grade: quote.grade,
    plan: quote.plan,
    premiumInr: quote.premium_inr,
    incidentCapInr: quote.incident_cap_inr,
    aggregateInr: quote.aggregate_inr,
    findings: JSON.parse(quote.findings_json) as string[],
    policyText: quote.policy_text,
    botRules: quote.bot_rules,
    quoteAt: quote.created_at,
  };
}
