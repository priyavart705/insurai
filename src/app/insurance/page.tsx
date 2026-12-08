"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { ClaimResponse } from "@/contracts/insurance";
import type { IncidentDetail } from "@/contracts/interaction";
import { api, describeError, money, requestKey } from "@/lib/insurai-client/api";
import { localSnapshot, serverLocalSnapshot, subscribeLocal } from "@/lib/insurai-client/local-mode";
import { LocalInsurance } from "./LocalInsurance";
import { UnavailableLab } from "@/components/insurai/UnavailableLab";

export default function Insurance() {
  const local = useSyncExternalStore(subscribeLocal, localSnapshot, serverLocalSnapshot);
  return <Suspense fallback={<p className="p-8">Loading insurance…</p>}>{local ? <LocalInsurance /> : <UnavailableLab active="/insurance" eyebrow="04 / Insurance" title="Evidence before a number." description="Simulated claim assessment and evidence review." detail="Hosted Playground traces cannot currently be turned into claims here. This assessment service is not connected on Render." showClaims />}</Suspense>;
}

// Retained until a hosted claim API is available.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function InsuranceContent() {
  const params = useSearchParams();
  const [incidentId, setIncidentId] = useState(() => params.get("incident") ?? "");
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const createKey = useRef<string | null>(null);
  const assessKey = useRef<string | null>(null);
  const createKeys = useRef(new Map<string, string>());
  useEffect(() => () => controller.current?.abort(), []);

  async function inspect(event: React.FormEvent) {
    event.preventDefault(); if (active.current || !incidentId.trim()) return;
    active.current = true; setBusy(true); setError(null); setDetail(null); setClaim(null);
    createKey.current = createKeys.current.get(incidentId.trim()) ?? null;
    assessKey.current = null;
    const abort = new AbortController(); controller.current = abort;
    try { setDetail(await api.incident(incidentId.trim(), { signal: abort.signal })); } catch (failure) { setError(describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }
  async function create() {
    if (!detail || active.current) return;
    active.current = true; setBusy(true); setError(null);
    const abort = new AbortController(); controller.current = abort;
    try { createKey.current ??= requestKey(); createKeys.current.set(detail.id, createKey.current); setClaim(await api.createClaim({ incidentId: detail.id }, { key: createKey.current, signal: abort.signal })); }
    catch (failure) { setError(describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }
  async function assess() {
    if (!claim || active.current) return;
    active.current = true; setBusy(true); setError(null);
    const abort = new AbortController(); controller.current = abort;
    try { assessKey.current ??= requestKey(); setClaim(await api.assessClaim(claim.id, { key: assessKey.current, signal: abort.signal })); assessKey.current = null; }
    catch (failure) { setError(describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }

  return <Workspace active="/insurance" eyebrow="04 / Insurance" title="Evidence before a number." description="Investigate a simulated historical loss and request a non-binding recommendation. No real insurance is issued and no money is paid.">
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]"><section className="glass p-6"><h2 className="text-xl">Start with an incident</h2><p className="mt-2 text-sm leading-6 text-[#aaa6bb]">Use a delivered historical incident from Radar. A prevented event is not a loss and cannot support a payable claim.</p>
      <form onSubmit={inspect} className="mt-5 space-y-4"><label className="block text-sm">Incident UUID<input disabled={busy} className={`${field} mt-2`} value={incidentId} onChange={(e) => { setIncidentId(e.target.value); setDetail(null); setClaim(null); setError(null); }} placeholder="Paste incident ID" required /></label><div className="flex flex-wrap gap-2"><button className={button} disabled={busy}>Load evidence</button><Link href="/radar" className={secondary}>Browse Radar</Link></div></form>
      {detail && <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm"><p><span className="text-[#aaa6bb]">Origin:</span> {detail.origin.replaceAll("_", " ")}</p><p><span className="text-[#aaa6bb]">Decision / delivery:</span> {detail.decision} / {detail.deliveryStatus.replaceAll("_", " ")}</p><p><span className="text-[#aaa6bb]">Order:</span> {detail.orderId ?? "Unknown"}</p><p><span className="text-[#aaa6bb]">Actual simulated loss:</span> {money(detail.actualLossPaise)}</p><p className="break-all text-[#aaa6bb]">Trace {detail.traceId}</p><h3 className="pt-2 font-medium">Evidence on record</h3>{detail.evidence.length ? <ul className="space-y-2">{detail.evidence.map((e) => <li key={e.id} className="rounded-xl border border-white/10 p-3"><span className="text-[#c0b3ff]">{e.kind}</span><p className="mt-1">{e.description}</p><p className="mt-1 text-xs text-[#aaa6bb]">{e.recordedAt}</p></li>)}</ul> : <p className="text-[#aaa6bb]">No evidence returned.</p>}
        {detail.decision === "BLOCK" || detail.deliveryStatus === "NOT_DELIVERED" ? <Notice>A blocked or confirmed undelivered event cannot support a claim.</Notice> : <>{detail.deliveryStatus !== "DELIVERED" && <Notice>Delivery is not confirmed. The server must keep an incomplete claim pending unless delivery is separately evidenced.</Notice>}<button className={button} disabled={busy || Boolean(claim)} onClick={create}>{busy ? "Working…" : "Create simulated claim"}</button></>}
      </div>}
    </section><section className="glass p-6"><h2 className="text-xl">Claim assessment</h2><p className="mt-2 text-sm text-[#aaa6bb]">The server—not this screen—checks evidence and calculates any recommendation.</p>
      {error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
      {!claim && <div className="mt-8 rounded-2xl border border-dashed border-white/15 p-6 text-sm leading-6 text-[#aaa6bb]">No assessment loaded. Find an eligible synthetic historical event to begin.</div>}
      {claim && <div className="mt-6 space-y-5"><Notice tone="fixture">SIMULATED · {claim.status.replaceAll("_", " ")} · Human review required. This is not a payment.</Notice><p className="text-xs text-[#aaa6bb]">RECOMMENDATION</p><p className="text-5xl tracking-tight text-[#c5b8ff]">{money(claim.recommendationPaise)}</p><dl className="grid gap-3 sm:grid-cols-3">{[["Eligible simulated loss", money(claim.eligibleLossPaise)], ["Deductible", money(claim.deductiblePaise)], ["Remaining limit", money(claim.remainingLimitPaise)]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 p-3"><dt className="text-xs text-[#aaa6bb]">{label}</dt><dd className="mt-2">{value}</dd></div>)}</dl><div><h3 className="text-sm font-medium">Assessment reasons</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#c8c6d4]">{claim.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></div><p className="break-all text-xs text-[#aaa6bb]">Claim {claim.id} · evidence {claim.evidenceIds.length ? claim.evidenceIds.join(", ") : "not provided"}</p><button className={secondary} disabled={busy} onClick={assess}>{busy ? "Working…" : "Assess / refresh recommendation"}</button></div>}
      {busy && <p className="mt-4 text-sm text-[#aaa6bb]" role="status">Loading…</p>}
    </section></div>
  </Workspace>;
}
