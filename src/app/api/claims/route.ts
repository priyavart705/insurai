import { getCase } from "@/engine/cases";
import { decide, hashText, transcriptHash } from "@/engine/decide";
import {
  causeAlreadyPaid,
  findLatestClaim,
  findLatestPay,
  getQuote,
  hasOrderPromise,
  hasTranscript,
  insertClaim,
} from "@/db/store";

export async function POST(request: Request) {
  const body = (await request.json()) as { caseId?: string; reuse?: boolean };
  const file = body.caseId ? getCase(body.caseId) : null;
  const quote = getQuote();
  if (!file || !quote) {
    return Response.json({ error: "Unknown case" }, { status: 400 });
  }

  if (body.reuse) {
    const existing = file.forcePrior ? findLatestClaim(file.id) : findLatestPay(file.id);
    if (existing) {
      return Response.json({
        id: existing.id,
        incident: file.title,
        transcript: file.transcript,
        evidence: existing.evidence,
        reused: true,
      });
    }
  }

  const rulesHash = hashText(quote.bot_rules);
  const hash = transcriptHash(file.transcript);
  const evidence = decide(file.transcript, file.order, {
    policyText: quote.policy_text,
    quoteAt: quote.created_at,
    incidentCapInr: quote.incident_cap_inr ?? 25000,
    aggregateRemainingInr: quote.aggregate_inr ?? 1000000,
    transcriptClaimed: hasTranscript(hash),
    orderPromiseClaimed: hasOrderPromise(file.order.id),
    causePaidWithSameRules:
      Boolean(file.forcePrior) || causeAlreadyPaid("nura", rulesHash),
  });

  const claim = insertClaim({
    quoteId: quote.id,
    merchantId: "nura",
    merchantName: "Puma",
    caseId: file.id,
    incident: file.title,
    evidence,
    rulesHash,
    transcriptHash: hash,
    orderId: file.order.id,
  });

  return Response.json({
    id: claim?.id,
    incident: file.title,
    transcript: file.transcript,
    evidence,
    rulesHash,
  });
}
