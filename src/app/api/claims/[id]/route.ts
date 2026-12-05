import { connection } from "next/server";
import { getCase } from "@/engine/cases";
import { getClaim } from "@/db/store";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/claims/[id]">,
) {
  await connection();
  const { id } = await ctx.params;
  const claim = getClaim(id);
  if (!claim) return Response.json({ error: "Not found" }, { status: 404 });
  const file = getCase(claim.caseId);
  return Response.json({
    id: claim.id,
    incident: claim.incident,
    merchantName: claim.merchantName,
    transcript: claim.transcript ?? file?.transcript ?? [],
    evidence: claim.evidence.decision ? claim.evidence : {
      decision: claim.decision,
      lossInr: claim.lossInr,
      coveredInr: claim.coveredInr,
      reason: claim.reason,
      promise: null,
      rule: null,
      order: null,
      fixNotice: null,
      brandKeepsInr: null,
      deductibleInr: 500,
      causeKey: claim.causeKey,
    },
    createdAt: claim.createdAt,
    rulesHash: claim.rulesHash,
  });
}

import { connection } from "next/server";
import { getCase } from "@/engine/cases";
import { findEarlierReport, getClaim, getNotice } from "@/db/store";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/claims/[id]">,
) {
  await connection();
  const { id } = await ctx.params;
  const claim = getClaim(id);
  if (!claim) return Response.json({ error: "Not found" }, { status: 404 });
  const file = getCase(claim.caseId);
  const prior =
    claim.decision === "decline"
      ? findEarlierReport({
          excludeId: claim.id,
          merchantId: claim.merchantId,
          causeKey: claim.causeKey,
          orderId: claim.orderId,
        })
      : null;
  return Response.json({
    id: claim.id,
    incident: claim.incident,
    merchantName: claim.merchantName,
    transcript: file?.transcript ?? [],
    prior: prior
      ? {
          id: prior.id,
          incident: prior.incident,
          coveredInr: prior.coveredInr,
          createdAt: prior.createdAt,
        }
      : null,
    evidence: claim.evidence.decision ? claim.evidence : {
      decision: claim.decision,
      lossInr: claim.lossInr,
      coveredInr: claim.coveredInr,
      reason: claim.reason,
      promise: null,
      rule: null,
      order: null,
      fixNotice: null,
      brandKeepsInr: null,
      deductibleInr: 500,
      causeKey: claim.causeKey,
    },
    createdAt: claim.createdAt,
    rulesHash: claim.rulesHash,
    notice: getNotice(claim.id),
  });
}
