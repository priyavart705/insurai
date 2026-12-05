import { getCase } from "@/engine/cases";
import { decide, hashText, transcriptHash } from "@/engine/decide";
import type { Message, ShopOrder } from "@/engine/types";
import {
  botEventsForCustomer,
  causeAlreadyPaid,
  findLatestClaim,
  findLatestClaimByOrder,
  findLatestPay,
  findOrderEvent,
  findRefundEvent,
  getQuote,
  hasOrderPromise,
  hasTranscript,
  insertClaim,
} from "@/db/store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    caseId?: string;
    reuse?: boolean;
    orderId?: string;
    incident?: string;
  };

  if (body.orderId) return fileByOrder(body.orderId, body.incident);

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
        transcript: existing.transcript ?? file.transcript,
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
    transcript: file.transcript,
  });

  return Response.json({
    id: claim?.id,
    incident: file.title,
    transcript: file.transcript,
    evidence,
    rulesHash,
  });
}

// The live path. The filing carries the order id only. The decision is made
// from the notes ACKO already stored: the chat from door one, the order from
// door two. The case files are not opened here.
async function fileByOrder(orderId: string, incident?: string) {
  const prior = findLatestClaimByOrder(orderId);
  if (prior) {
    return Response.json({
      id: prior.id,
      incident: prior.incident,
      transcript: prior.transcript ?? [],
      evidence: prior.evidence,
      reused: true,
    });
  }

  const orderEvent = findOrderEvent(orderId);
  if (!orderEvent) {
    return Response.json(
      { error: "No order on file. ACKO never received this order." },
      { status: 404 },
    );
  }

  const lines = botEventsForCustomer(orderEvent.customerKey);
  if (lines.length === 0) {
    return Response.json(
      { error: "No chat on file. ACKO never received this conversation." },
      { status: 404 },
    );
  }

  const refund = findRefundEvent(orderId);
  if (!refund || refund.customerKey !== orderEvent.customerKey) {
    return Response.json(
      { error: "No refund on file. The brand has not paid this shopper." },
      { status: 404 },
    );
  }
  if (refund.amountInr !== orderEvent.amountInr) {
    return Response.json(
      { error: "The refund does not match the order." },
      { status: 400 },
    );
  }

  const quote = getQuote();
  if (!quote) {
    return Response.json({ error: "Missing quote" }, { status: 400 });
  }

  const transcript: Message[] = lines.map((line) => ({
    id: line.messageId,
    at: line.at,
    actor: line.actor === "bot" || line.actor === "human" ? line.actor : null,
    from: line.from as Message["from"],
    text: line.text,
  }));
  const order: ShopOrder = {
    id: orderEvent.orderId,
    sku: orderEvent.item,
    amountInr: orderEvent.amountInr,
    placedAt: orderEvent.placedAt,
  };

  const rulesHash = hashText(quote.bot_rules);
  const hash = transcriptHash(transcript);
  const evidence = decide(transcript, order, {
    policyText: quote.policy_text,
    quoteAt: quote.created_at,
    incidentCapInr: quote.incident_cap_inr ?? 25000,
    aggregateRemainingInr: quote.aggregate_inr ?? 1000000,
    transcriptClaimed: hasTranscript(hash),
    orderPromiseClaimed: hasOrderPromise(orderEvent.orderId),
    causePaidWithSameRules: causeAlreadyPaid("nura", rulesHash),
  });
  evidence.refund = {
    amountInr: refund.amountInr,
    paidAt: refund.paidAt,
    note: refund.note,
  };
  evidence.cover = {
    quoteAt: quote.created_at,
    chatAt: transcript[0]?.at ?? refund.requestedAt,
  };

  const claim = insertClaim({
    quoteId: quote.id,
    merchantId: "nura",
    merchantName: "Puma",
    caseId: lines[0].conversationId,
    incident: incident ?? `Shop order ${orderEvent.orderId}`,
    evidence,
    rulesHash,
    transcriptHash: hash,
    orderId: orderEvent.orderId,
    transcript,
  });

  return Response.json({
    id: claim?.id,
    incident: incident ?? `Shop order ${orderEvent.orderId}`,
    transcript,
    evidence,
    rulesHash,
  });
}
