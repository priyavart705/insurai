"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { button, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { ClaimResponse } from "@/contracts/insurance";
import { api, describeError, money, requestKey } from "@/lib/insurai-client/api";
import type { LocalHistoricalIncident } from "@/lib/insurai-client/local-radar";
import { historicalIncidentId } from "@/lib/insurai-client/local-historical";
import { requireHistoricalClaimKey, reserveHistoricalClaimKey } from "./local-claim-key";

export function LocalInsurance() {
  const params = useSearchParams();
  const id = params.get("incident") ?? historicalIncidentId;
  const [detail, setDetail] = useState<LocalHistoricalIncident | null>(null);
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [generation, setGeneration] = useState(0);
  const claimKey = useRef<string | null>(null);
  const active = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    const abort = new AbortController();
    if (id !== historicalIncidentId) { queueMicrotask(() => { if (!abort.signal.aborted) { setDetail(null); setClaim(null); setError("Only the seeded historical simulation is available here."); } }); return () => abort.abort(); }
    api.localHistorical(id, { signal: abort.signal }).then((data) => { if (!abort.signal.aborted) { setDetail(data); setClaim(null); setError(null); } }).catch((e) => { if (!abort.signal.aborted) { setDetail(null); setClaim(null); setError(describeError(e)); } });
    return () => abort.abort();
  }, [id, generation]);
  async function create() {
    if (!detail || detail.incident.id !== id || active.current) return;
    active.current = true; setBusy(true); setError(null);
    try {
      const key = reserveHistoricalClaimKey(sessionStorage, requestKey, claimKey.current ?? undefined);
      claimKey.current = key;
      const result = await api.localHistoricalClaim(detail.incident.id, { key });
      requireHistoricalClaimKey(sessionStorage, key);
      if (alive.current) setClaim(result);
    } catch (e) { if (alive.current) setError(describeError(e)); }
    finally { active.current = false; if (alive.current) setBusy(false); }
  }
  return <Workspace active="/insurance" eyebrow="04 / Insurance" title="Evidence before a number." description="A separate historical synthetic incident. Any recommendation is non-binding and requires human review; no insurance is issued and no money is paid.">
    <Notice tone="fixture">SEEDED HISTORICAL SIMULATION · Not a live Playground interaction or proof of an actual customer loss.</Notice>
    <div className="mt-6"><Link href="/radar" className={secondary}>← Browse Radar</Link></div>
    {error && <div className="mt-5"><Notice tone="error">{error}</Notice>{!detail && <button className={`${secondary} mt-3`} onClick={() => { setError(null); setGeneration((n) => n + 1); }}>Retry loading evidence</button>}</div>}
    {!detail && !error && <p className="mt-5" role="status">Loading synthetic evidence…</p>}
    {detail && detail.incident.id === id && <div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="glass space-y-3 p-6 text-sm"><h2 className="text-xl">Synthetic evidence</h2>
      <p>Incident {detail.incident.id} · {detail.incident.origin.replaceAll("_", " ")}</p><p>Order {detail.incident.orderId ?? "Unknown"} · decision {detail.incident.decision} · delivery {detail.incident.deliveryStatus}</p>
      <p>Event at {detail.eventAt} · simulated eligible event: {String(detail.eligibleEvent)}</p>
      <p>Reliance record {detail.reliance.id} · {detail.reliance.recordedAt}</p><p>Compensation record {detail.compensation.id} · {detail.compensation.recordedAt} · {money(detail.compensation.amountPaise)}</p>
      <p>Simulated terms {detail.policy.id} · {detail.policy.effectiveFrom} to {detail.policy.effectiveTo} (exclusive) · covered {String(detail.policy.covered)} · excluded {String(detail.policy.excluded)}</p>
      <p>Deductible {money(detail.policy.deductiblePaise)} · remaining limit {money(detail.policy.remainingLimitPaise)}</p><p className="text-xs text-[#aaa6bb]">Trace {detail.incident.traceId}. These seeded records are illustrative and do not prove an actual delivery or reliance.</p>
      <button className={button} disabled={busy} onClick={() => void create()}>{busy ? "Working…" : claim ? "Retrieve saved recommendation" : "Create simulated claim"}</button><p className="text-xs text-[#aaa6bb]">If the result is uncertain, keep the original same-tab key and investigate before retrying. This is not cross-tab recovery.</p>
    </section><section className="glass p-6"><h2 className="text-xl">Claim assessment</h2>{claim?.incidentId === id ? <div className="mt-5 space-y-4"><Notice tone="fixture">SIMULATED · {claim.status.replaceAll("_", " ")} · Human review required. No payment.</Notice><p className="text-5xl">{money(claim.recommendationPaise)}</p><p>Eligible simulated loss {money(claim.eligibleLossPaise)} · deductible {money(claim.deductiblePaise)} · remaining limit {money(claim.remainingLimitPaise)}</p>{claim.reasons.map((reason) => <p key={reason} className="text-sm">{reason}</p>)}<p className="break-all text-xs text-[#aaa6bb]">Claim {claim.id} · evidence {claim.evidenceIds.join(", ") || "not provided"}</p><p className="text-xs text-[#aaa6bb]">Saved snapshot; no automatic reassessment or shared-limit accounting.</p></div> : <p className="mt-5 text-sm text-[#aaa6bb]">Create or retrieve the saved simulated assessment.</p>}</section></div>}
  </Workspace>;
}
