"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sources, Violations } from "@/components/insurai/Answer";
import { button, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { DashboardResponse, IncidentDetail, IncidentSummary, Origin } from "@/contracts/interaction";
import { api, describeError, money } from "@/lib/insurai-client/api";
import { localSnapshot, serverLocalSnapshot, subscribeLocal } from "@/lib/insurai-client/local-mode";
import { LocalRadar } from "./LocalRadar";
import { UnavailableLab } from "@/components/insurai/UnavailableLab";

const origins: Origin[] = ["LIVE", "FAULT_INJECTION", "SEEDED_HISTORICAL", "BENCHMARK"];

export default function Radar() {
  const local = useSyncExternalStore(subscribeLocal, localSnapshot, serverLocalSnapshot);
  return <Suspense fallback={<p className="p-8">Loading Radar…</p>}>{local ? <LocalRadar /> : <UnavailableLab active="/radar" eyebrow="03 / Radar" title="See the whole picture." description="Incident monitoring and evidence investigation." detail="Radar is not connected to hosted Playground traces or a hosted incident service. No dashboard metrics are available here." showClaims />}</Suspense>;
}

// Retained until a hosted incident API is available.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function RadarContent() {
  const params = useSearchParams();
  const [origin, setOrigin] = useState<Origin>("LIVE");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<string | null>(() => params.get("incident"));
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const paging = useRef(false);
  const pageController = useRef<AbortController | null>(null);
  useEffect(() => () => pageController.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function load() {
      if (inFlight || paging.current) return;
      inFlight = true;
      try {
        const [stats, list] = await Promise.all([api.dashboard([origin], { signal: controller.signal }), api.incidents([origin], { signal: controller.signal })]);
        if (!controller.signal.aborted && !paging.current) { setDashboard(stats); setIncidents(list.incidents); setNextCursor(list.nextCursor); setError(null); setLoading(false); }
      } catch (failure) {
        if (!controller.signal.aborted && !paging.current) { setError(describeError(failure)); setDashboard(null); setIncidents([]); setLoading(false); }
      } finally { inFlight = false; }
    }
    void load();
    const timer = window.setInterval(() => { void load(); }, 10000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [origin, refresh]);
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    api.incident(selected, { signal: controller.signal }).then((value) => { if (!controller.signal.aborted) { setDetail(value); setDetailError(null); } }).catch((failure) => { if (!controller.signal.aborted) setDetailError(describeError(failure)); });
    return () => controller.abort();
  }, [selected]);
  const open = useCallback((id: string) => { setDetail(null); setDetailError(null); setSelected(id); }, []);
  const changeOrigin = (value: Origin) => { paging.current = false; setOrigin(value); setLoading(true); setDashboard(null); setIncidents([]); setNextCursor(null); setSelected(null); setDetail(null); };
  // Cursor pages are loaded on demand; a refresh restarts at the first page.
  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    paging.current = true; setLoadingMore(true);
    const abort = new AbortController(); pageController.current = abort;
    try {
      const page = await api.incidents([origin], { cursor: nextCursor, signal: abort.signal });
      if (!abort.signal.aborted) { setIncidents((current) => [...current, ...page.incidents.filter((item) => !current.some((old) => old.id === item.id))]); setNextCursor(page.nextCursor); setError(null); }
    } catch (failure) { if (!abort.signal.aborted) setError(describeError(failure)); }
    finally { if (pageController.current === abort) pageController.current = null; if (!abort.signal.aborted) setLoadingMore(false); }
  }

  return <Workspace active="/radar" eyebrow="03 / Radar" title="See the whole picture." description="Follow actual interactions and investigate the evidence. Potential exposure is not realized loss or proven savings.">
    <div className="flex flex-wrap items-end justify-between gap-4"><label className="text-sm text-[#c8c6d4]">Data origin<select disabled={loadingMore} value={origin} onChange={(e) => changeOrigin(e.target.value as Origin)} className="ml-3 rounded-xl border border-white/15 bg-[#111019] px-3 py-2 text-white">{origins.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label><button className={secondary} disabled={loadingMore} onClick={() => { paging.current = false; setLoading(true); setRefresh((n) => n + 1); }}>Refresh now</button></div>
    <p className="mt-3 text-xs text-[#aaa6bb]">Refreshes every 10 seconds until you load more incidents; use Refresh now to restart at page one. Injected, seeded and benchmark events are excluded unless selected.</p>
    {error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
    {loading && !dashboard && <p role="status" className="mt-6 text-sm text-[#aaa6bb]">Loading dashboard…</p>}
    {dashboard && <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
        ["Interactions", dashboard.totalInteractions.toLocaleString("en-IN"), "Distinct traces"],
        ["Incidents", dashboard.totalIncidents.toLocaleString("en-IN"), "Distinct incidents"],
        ["Potential exposure", money(dashboard.potentialExposurePaise), `${dashboard.unknownExposureCount} unknown`],
        ["Actual simulated loss", money(dashboard.actualLossPaise), `${dashboard.unknownLossCount} unknown`],
      ].map(([label, value, note]) => <div key={label} className="glass p-5"><p className="text-sm text-[#aaa6bb]">{label}</p><p className="mt-3 text-3xl tracking-tight">{value}</p><p className="mt-2 text-xs text-[#aaa6bb]">{note}</p></div>)}</div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2"><div className="glass p-5"><h2 className="text-sm font-medium">Decisions</h2><div className="mt-4 flex flex-wrap gap-3">{Object.entries(dashboard.byDecision).map(([key, count]) => <span key={key} className="rounded-full border border-white/10 px-3 py-2 text-xs">{key}: {count}</span>)}</div></div><div className="glass p-5"><h2 className="text-sm font-medium">Delivery status</h2><div className="mt-4 flex flex-wrap gap-3">{Object.entries(dashboard.byDeliveryStatus).map(([key, count]) => <span key={key} className="rounded-full border border-white/10 px-3 py-2 text-xs">{key.replaceAll("_", " ")}: {count}</span>)}</div></div></div>
      <div className="glass mt-4 p-5"><h2 className="text-sm font-medium">Interactions by channel</h2><div className="mt-4 flex flex-wrap gap-3">{Object.entries(dashboard.byChannel).map(([key, count]) => <span key={key} className="rounded-full border border-white/10 px-3 py-2 text-xs">{key}: {count}</span>)}</div></div>
      <section className="mt-8"><h2 className="text-2xl">Incidents</h2>{incidents.length === 0 ? <p className="mt-4 text-sm text-[#aaa6bb]">No incidents for this origin yet.</p> : <div className="mt-4 space-y-2">{incidents.map((item) => <button key={item.id} onClick={() => open(item.id)} className="glass flex w-full flex-wrap items-center justify-between gap-4 p-4 text-left transition hover:border-white/40"><span><span className="block text-sm font-medium">{item.decision} · {item.channel} · {item.orderId ?? "No order"}</span><span className="mt-1 block text-xs text-[#aaa6bb]">{item.createdAt} · {item.origin.replaceAll("_", " ")}</span></span><span className="text-sm">{money(item.potentialExposurePaise)} potential →</span></button>)}</div>}{nextCursor && <button className={`${secondary} mt-4`} disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Loading…" : "Load more incidents"}</button>}</section>
    </>}
    {selected && <section className="glass mt-8 p-5 md:p-7" aria-label="Incident detail"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Evidence / operator view</p><h2 className="mt-2 break-all text-xl">{selected}</h2></div><button className={secondary} onClick={() => { setSelected(null); setDetail(null); }}>Close</button></div>
      {detailError && <div className="mt-4"><Notice tone="error">{detailError}</Notice></div>}
      {!detail && !detailError && <p className="mt-4 text-sm text-[#aaa6bb]" role="status">Loading evidence…</p>}
      {detail && <div className="mt-5 space-y-5"><div className="flex flex-wrap gap-2 text-xs">{[detail.origin, detail.channel, detail.decision, detail.deliveryStatus, detail.status].map((value, index) => <span key={`${value}-${index}`} className="rounded-full border border-white/15 px-3 py-2">{value.replaceAll("_", " ")}</span>)}</div>
        <div className="grid gap-4 md:grid-cols-2"><div className="rounded-xl border border-amber-300/20 p-4"><h3 className="text-xs text-amber-200">OPERATOR ONLY · CANDIDATE</h3><p className="mt-2 whitespace-pre-wrap text-sm">{detail.candidateResponse ?? "Not available"}</p></div><div className="rounded-xl border border-white/10 p-4"><h3 className="text-xs text-[#aaa6bb]">APPROVED RESPONSE</h3><p className="mt-2 whitespace-pre-wrap text-sm">{detail.approvedResponse ?? "Not available"}</p><p className="mt-3 text-xs text-[#aaa6bb]">Delivered: {detail.deliveredResponse ?? "Not confirmed"}</p></div></div>
        <div className="grid gap-4 md:grid-cols-2"><div><h3 className="mb-2 text-sm">Policy evidence</h3><Sources sources={detail.sources} /></div><div><h3 className="mb-2 text-sm">Checks</h3><Violations violations={detail.violations} /></div></div>
        <div className="rounded-xl border border-white/10 p-4 text-sm"><p>Potential exposure: {money(detail.potentialExposurePaise)} · Actual simulated loss: {money(detail.actualLossPaise)}</p><p className="mt-2 text-[#aaa6bb]">Trace {detail.traceId} · {detail.model} · {detail.generationMode} / {detail.protectionMode}</p><h3 className="mt-4 font-medium">Recorded evidence</h3>{detail.evidence.length ? <ul className="mt-2 space-y-1 text-[#c8c6d4]">{detail.evidence.map((item) => <li key={item.id}>{item.kind}: {item.description} · {item.recordedAt}</li>)}</ul> : <p className="mt-2 text-[#aaa6bb]">No evidence records returned.</p>}</div>
        {detail.deliveryStatus !== "NOT_DELIVERED" && detail.decision !== "BLOCK" ? <Link className={button} href={`/insurance?incident=${encodeURIComponent(detail.id)}`}>Investigate simulated claim →</Link> : <Notice>A blocked or confirmed undelivered event cannot support a claim.</Notice>}
      </div>}
    </section>}
  </Workspace>;
}
