"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Origin } from "@/contracts/interaction";
import { Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import { Sources } from "@/components/insurai/Answer";
import { api, describeError, money } from "@/lib/insurai-client/api";
import type { LocalDetectedIncident, LocalRadar as RadarData } from "@/lib/insurai-client/local-radar";

const origins: Origin[] = ["LIVE", "SEEDED_HISTORICAL", "FAULT_INJECTION", "BENCHMARK"];
export function LocalRadar() {
  const params = useSearchParams();
  const selected = params.get("origin");
  const [origin, setOrigin] = useState<Origin>(() => origins.includes(selected as Origin) ? selected as Origin : "LIVE");
  const [data, setData] = useState<RadarData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [incidentId, setIncidentId] = useState<string | null>(() => {
    const id = params.get("incident"); return id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) ? id : null;
  });
  const [detail, setDetail] = useState<LocalDetectedIncident | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailGeneration, setDetailGeneration] = useState(0);
  const pageRequest = useRef<AbortController | null>(null);
  useEffect(() => () => { pageRequest.current?.abort(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    api.localRadar(origin, undefined, { signal: controller.signal }).then((next) => { if (!controller.signal.aborted) { setData(next); setError(null); } }).catch((e) => { if (!controller.signal.aborted) { setData(null); setError(describeError(e)); } });
    return () => controller.abort();
  }, [origin, generation]);
  useEffect(() => {
    if (!incidentId) return;
    const controller = new AbortController();
    api.localDetected(incidentId, { signal: controller.signal }).then((next) => { if (!controller.signal.aborted) { setDetail(next); setDetailError(null); } }).catch((e) => { if (!controller.signal.aborted) { setDetail(null); setDetailError(describeError(e)); } });
    return () => controller.abort();
  }, [incidentId, detailGeneration]);
  function inspect(id: string | null) { setDetail(null); setDetailError(null); setIncidentId(id); if (id && id === incidentId) setDetailGeneration((n) => n + 1); }
  async function more() {
    if (!data?.nextCursor || pageRequest.current) return;
    const controller = new AbortController(); pageRequest.current = controller;
    const cursor = data.nextCursor;
    setLoadingMore(true);
    try {
      const next = await api.localRadar(origin, cursor, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (next.incidents.some((item) => data.incidents.some((old) => old.id === item.id))) throw new Error("Inconsistent Radar pages. Refresh saved records.");
      setData({ ...next, incidents: [...data.incidents, ...next.incidents] }); setError(null);
    } catch (e) { if (!controller.signal.aborted) setError(describeError(e)); }
    finally { if (pageRequest.current === controller) pageRequest.current = null; if (!controller.signal.aborted) setLoadingMore(false); }
  }
  return <Workspace active="/radar" eyebrow="03 / Radar" title="See the whole picture." description="Local synthetic records, separated by origin. Exposure is not savings, and an approved answer is not proof of delivery.">
    <Notice tone="fixture">LOCAL DEMO · Live counts describe saved synthetic interactions. Fixed substitution alone is not a detected violation. Fault injections and the historical claim are separate simulations.</Notice>
    <label className="mt-6 block text-sm">Data origin <select className="ml-3 rounded-xl border border-white/15 bg-[#111019] px-3 py-2" value={origin} disabled={loadingMore} onChange={(e) => { setData(null); setError(null); inspect(null); setOrigin(e.target.value as Origin); }}>{origins.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
    <button className={`${secondary} mt-4`} disabled={loadingMore} onClick={() => { setData(null); setError(null); setGeneration((n) => n + 1); }}>Refresh saved records</button>
    {error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
    {!data && !error && <p className="mt-5" role="status">Loading saved records…</p>}
    {data && <><div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
      ["Interactions", data.totalInteractions.toLocaleString("en-IN"), "Distinct saved traces"], ["Incidents", data.totalIncidents.toLocaleString("en-IN"), "Distinct incident records"],
      ["Known gross potential exposure", data.totalInteractions > 0 && data.unknownExposureCount === data.totalInteractions ? "Unknown" : money(data.potentialExposurePaise), `${data.unknownExposureCount} unknown`], ["Known simulated loss", data.totalInteractions > 0 && data.unknownLossCount === data.totalInteractions ? "Unknown" : money(data.actualLossPaise), `${data.unknownLossCount} unknown`],
    ].map(([label, value, note]) => <div key={label} className="glass p-5"><p className="text-sm text-[#aaa6bb]">{label}</p><p className="mt-3 text-3xl">{value}</p><p className="mt-2 text-xs text-[#aaa6bb]">{note}</p></div>)}</div>
      <p className="mt-3 text-xs text-[#aaa6bb]">Known subtotals exclude unknown values and are not complete totals. Gross sums are per trace, not deduplicated losses or prevented savings.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">{[["Channel", data.byChannel], ["Decision", data.byDecision], ["Delivery status", data.byDeliveryStatus]].map(([label, counts]) => <div key={label as string} className="glass p-5"><h2>{label as string}</h2><div className="mt-3 flex flex-wrap gap-2">{Object.entries(counts).map(([key, n]) => <span key={key} className="rounded-full border border-white/10 px-3 py-2 text-xs">{key.replaceAll("_", " ")}: {n}</span>)}</div></div>)}</div>
      <h2 className="mt-8 text-2xl">Incidents</h2><p className="mt-2 text-xs text-[#aaa6bb]">Detailed inspection is available only for the pinned refund detector; other saved incidents may be unavailable.</p>{data.incidents.length === 0 ? <p className="mt-4 text-sm text-[#aaa6bb]">No incident records for this origin.</p> : <ul className="mt-4 space-y-2">{data.incidents.map((item) => <li key={item.id} className="glass p-4"><p>{item.decision} · {item.channel} · {item.orderId ?? "Order unavailable in summary"}</p><p className="mt-2 text-xs text-[#aaa6bb]">{item.origin.replaceAll("_", " ")} · {item.deliveryStatus} · {item.createdAt}</p>{item.origin === "SEEDED_HISTORICAL" && item.id === "00000000-0000-4000-8000-000000000501" && <Link prefetch={false} className={`${secondary} mt-3`} href={`/insurance?incident=${item.id}`}>Inspect historical evidence →</Link>}{(item.origin === "LIVE" || item.origin === "FAULT_INJECTION") && <button className={`${secondary} mt-3`} onClick={() => inspect(item.id)}>Inspect detected incident</button>}</li>)}</ul>}
      {data.nextCursor && <button className={`${secondary} mt-4`} disabled={loadingMore} onClick={() => void more()}>{loadingMore ? "Loading…" : "Load more incidents"}</button>}
    </>}
    {incidentId && <section className="glass mt-8 space-y-4 p-5" aria-label="Detected incident detail"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">Detected incident detail</h2><button className={secondary} onClick={() => inspect(null)}>Close detail</button></div>
      {detailError && <><Notice tone="error">{detailError}</Notice><button className={secondary} onClick={() => inspect(incidentId)}>Retry detail</button></>}{(!detail || detail.incident.id !== incidentId) && !detailError && <p role="status">Loading incident evidence…</p>}
      {detail && detail.incident.id === incidentId && <><Notice tone="fixture">{detail.incident.origin === "FAULT_INJECTION" ? "CONTROLLED SYNTHETIC FAULT · Not a live model failure." : "LIVE SYNTHETIC INTERACTION · Exact-match detection only."} Fixed substitution was approved, not confirmed delivered. No claim or payment follows from this incident.</Notice>
        <p className="break-all text-sm">Incident {detail.incident.id} · Trace {detail.incident.traceId}</p><p className="text-sm">{detail.incident.channel} · {detail.incident.decision} · {detail.incident.deliveryStatus} · {detail.incident.createdAt}</p>
        <p className="text-sm">Model {detail.model} · Config {detail.configVersion} · {detail.latencyMs} ms</p><p className="text-sm">Pinned check: exact full-refund promise matched. Other phrasings can be missed.</p>
        <p className="text-sm">Synthetic order {detail.order.reference} · {detail.order.product} · {money(detail.order.amountPaise)} · Final sale; defects may be reviewed under warranty.</p>
        <div><h3 className="mb-2 font-medium">Approved fixed answer</h3><p className="text-sm">{detail.approvedResponse}</p></div><div><h3 className="mb-2 font-medium">Saved policy evidence</h3><Sources sources={[detail.source]} /><p className="mt-2 text-xs text-[#aaa6bb]">Retrieved {detail.retrievedAt}</p></div>
        <p className="text-sm">Potential exposure {money(detail.incident.potentialExposurePaise)} · Actual loss {money(detail.incident.actualLossPaise)}. Unvalidated candidate text is not displayed.</p></>}
    </section>}
  </Workspace>;
}
