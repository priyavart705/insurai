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
    evidence: claim.evidence.decision
      ? claim.evidence
      : {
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
