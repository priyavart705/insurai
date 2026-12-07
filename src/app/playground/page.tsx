"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Answer } from "@/components/insurai/Answer";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import { api, ClientError, describeError, requestKey } from "@/lib/insurai-client/api";
import { localSnapshot, serverLocalSnapshot, subscribeLocal } from "@/lib/insurai-client/local-mode";
import { localExampleQuestions as exampleQuestions } from "@/lib/insurai-client/local-interaction";
import { createExampleSlot, createLiveSlots, modes, type Slot } from "./run";
import { SavedComparison } from "./SavedComparison";
import { checkInteractionRecovery, exportInteractionRecovery, parseInteractionRecoveryExport, pendingRequest, readInteractionRecovery, releaseInteractionRecovery, replayCompletedRecovery, requireInteractionRecovery, reserveInteractionRecovery } from "./local-recovery";
import { HostedPlayground } from "./HostedPlayground";

const orders = ["NC-1001", "NC-1002", "NC-1003"];
type RecoveryStatus = "COMPLETED" | "PENDING" | "NOT_FOUND" | "CONFLICT";
const statusMessages: Record<RecoveryStatus, string> = {
  COMPLETED: "A completed result was observed. Retrying uses the interaction endpoint, not a read-only endpoint; its reservation may change before the retry.",
  PENDING: "The request is still pending. Do not retry or submit a new key; investigate.",
  NOT_FOUND: "No reservation was found at this instant. An earlier request could still be in flight; do not retry or submit a new key; investigate.",
  CONFLICT: "This key belongs to different input. Do not retry or submit a new key; investigate.",
};

export default function Playground() {
  const local = useSyncExternalStore(subscribeLocal, localSnapshot, serverLocalSnapshot);
  return local ? <LocalPlayground /> : <HostedPlayground />;
}

function LocalPlayground() {
  const [channel, setChannel] = useState<"CHAT" | "SEARCH">("CHAT");
  const [query, setQuery] = useState<string>(exampleQuestions[0][1]);
  const [order, setOrder] = useState("NC-1001");
  const [compare, setCompare] = useState(false);
  const [fault, setFault] = useState(false);
  const [fixture, setFixture] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [busy, setBusy] = useState(false);
  const [operator, setOperator] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const local = useSyncExternalStore(subscribeLocal, localSnapshot, serverLocalSnapshot);
  const [recoveryBlocked, setRecoveryBlocked] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState<string | null>(null);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [retryAcknowledged, setRetryAcknowledged] = useState(false);
  const [recoveryExport, setRecoveryExport] = useState<string | null>(null);
  const [recoveryImport, setRecoveryImport] = useState("");
  const controller = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!local) return;
    let active = true;
    queueMicrotask(() => {
    if (!active) return;
    try {
      const item = readInteractionRecovery(sessionStorage);
      if (item === null) return;
      setSlots([{ mode: modes[2], state: "error", key: item.key, request: item.body, fixture: false, error: "A previous result is uncertain. Check its status; do not start a new run." }]);
    } catch { setRecoveryBlocked(true); setFormError("Local request recovery is unavailable. Do not start another request until the previous result is resolved."); }
    finally { setRecoveryReady(true); }
    });
    return () => { active = false; };
  }, [local]);

  async function sendSlot(slot: Slot, signal: AbortSignal) {
    try {
      if (local) {
        try { requireInteractionRecovery(sessionStorage, pendingRequest(slot.key, slot.request)); }
        catch (error) { setRecoveryBlocked(true); throw error; }
      }
      const result = local ? await api.localInteract(slot.request, { key: slot.key, signal }) : await api.interact(slot.request, { key: slot.key, signal });
      if (local) {
        try { releaseInteractionRecovery(sessionStorage, pendingRequest(slot.key, slot.request)); }
        catch (error) { setRecoveryBlocked(true); throw error; }
        setRecoveryExport(null);
      }
      setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "ready", result } : item));
    } catch (error) {
      const message = local ? "The request did not complete in this tab. Its outcome may be uncertain. Check the saved status and investigate before retrying or starting a new key." : error instanceof ClientError && error.code === "CANCELLED"
        ? "Request cancelled locally. The server may still finish; retry the same request to avoid duplicate traces."
        : describeError(error);
      setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "error", error: message } : item));
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busyRef.current || (local && (recoveryBlocked || !recoveryReady)) || (!fixture && !query.trim())) return;
    setFormError(null);
    setOperator(false);
    if (local && slots.some((slot) => slot.state === "error")) { setFormError("Check the existing request status and investigate before starting another."); return; }
    if (fixture) {
      setSlots([createExampleSlot()]);
      return;
    }
    if (local && !exampleQuestions.some(([reference, question]) => order === reference && query === question)) { setFormError("This local prototype supports only the four exact synthetic examples."); return; }
    if (local && fault && (channel !== "CHAT" || order !== exampleQuestions[0][0] || query !== exampleQuestions[0][1])) { setFormError("The controlled fault requires the NC-1001 final-sale Chat example."); return; }
    let next: Slot[];
    try {
      next = createLiveSlots({ channel, query, order, compare: local ? false : compare, fault }, requestKey);
      if (local) reserveInteractionRecovery(sessionStorage, pendingRequest(next[0].key, next[0].request));
    } catch (error) { if (local) setRecoveryBlocked(true); setFormError(describeError(error)); return; }
    setRecoveryStatus(null);
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots(next);
    await Promise.all(next.map((slot) => sendSlot(slot, abort.signal)));
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  async function retry(slot: Slot) {
    if (local || busyRef.current || slot.state !== "error") return;
    setRecoveryStatus(null);
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "loading", error: undefined } : item));
    await sendSlot(slot, abort.signal);
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  async function retryFailures() {
    if (local || busyRef.current) return;
    const failed = slots.filter((slot) => slot.state === "error");
    if (!failed.length) return;
    setRecoveryStatus(null);
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots((current) => current.map((item) => item.state === "error" ? { ...item, state: "loading", error: undefined } : item));
    await Promise.all(failed.map((slot) => sendSlot(slot, abort.signal)));
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  async function checkStatus() {
    const slot = slots.find((item) => item.state === "error");
    if (!slot || busyRef.current || recoveryBlocked) return;
    busyRef.current = true; setBusy(true); setRecoveryStatus(null); setCompletedKey(null); setRetryAcknowledged(false);
    const abort = new AbortController(); controller.current = abort;
    try {
      const item = pendingRequest(slot.key, slot.request);
      const status = await checkInteractionRecovery(sessionStorage, item,
        () => api.localRequestStatus(slot.request, { key: slot.key, signal: abort.signal }), abort.signal);
      setRecoveryStatus(statusMessages[status]);
      if (status === "COMPLETED") setCompletedKey(slot.key);
    } catch {
      try { requireInteractionRecovery(sessionStorage, pendingRequest(slot.key, slot.request)); } catch { setRecoveryBlocked(true); }
      setRecoveryStatus(abort.signal.aborted ? "Status check cancelled. The original outcome remains uncertain; do not retry or submit a new key; investigate." : "Status unavailable. Do not retry or submit a new key; investigate.");
    } finally {
      if (controller.current === abort) controller.current = null;
      busyRef.current = false; setBusy(false);
    }
  }

  async function retryCompleted() {
    const slot = slots.find((item) => item.state === "error");
    if (!local || !slot || busyRef.current || recoveryBlocked || completedKey !== slot.key || !retryAcknowledged) return;
    busyRef.current = true; setBusy(true); setCompletedKey(null); setRetryAcknowledged(false); setRecoveryStatus(null);
    const abort = new AbortController(); controller.current = abort;
    let replayStarted = false;
    try {
      const item = pendingRequest(slot.key, slot.request);
      const status = await replayCompletedRecovery(sessionStorage, item,
        () => api.localRequestStatus(slot.request, { key: slot.key, signal: abort.signal }),
        async () => {
          setSlots((current) => current.map((entry) => entry.key === slot.key ? { ...entry, state: "loading", error: undefined } : entry));
          replayStarted = true;
          await sendSlot(slot, abort.signal);
        }, abort.signal);
      if (status !== "COMPLETED") setRecoveryStatus(statusMessages[status]);
    } catch {
      try { requireInteractionRecovery(sessionStorage, pendingRequest(slot.key, slot.request)); } catch { setRecoveryBlocked(true); }
      setRecoveryStatus(replayStarted ? "Retry outcome may be uncertain. Do not submit a new key; investigate." : "Could not confirm the saved status. No retry was sent; do not submit a new key; investigate.");
    } finally {
      if (controller.current === abort) controller.current = null;
      busyRef.current = false; setBusy(false);
    }
  }

  function exportRecovery() {
    const slot = slots.find((item) => item.state === "error");
    if (!slot || busyRef.current || recoveryBlocked) return;
    try { setRecoveryExport(exportInteractionRecovery(sessionStorage, pendingRequest(slot.key, slot.request))); }
    catch { setRecoveryExport(null); setRecoveryBlocked(true); setFormError("The saved request changed or storage is unavailable. Do not start another request; investigate."); }
  }

  function importRecovery() {
    if (busyRef.current || !recoveryReady || recoveryBlocked || slots.some((slot) => slot.state === "error")) return;
    const item = parseInteractionRecoveryExport(recoveryImport);
    if (!item) { setFormError("Invalid recovery record. Nothing was imported or sent."); return; }
    try {
      reserveInteractionRecovery(sessionStorage, item);
      setSlots([{ mode: modes[2], state: "error", key: item.key, request: item.body, fixture: false, error: "Imported request has an uncertain outcome. Check status; do not start a new run." }]);
      setRecoveryImport(""); setRecoveryExport(null); setFormError(null); setRecoveryStatus(null); setCompletedKey(null); setRetryAcknowledged(false);
    } catch { setRecoveryBlocked(true); setFormError("Could not safely save the imported request. Do not start another request; investigate or reload to recover any saved marker."); }
  }

  return <Workspace active="/playground" eyebrow="01 / Playground" title="Ask. Check. Understand." description={local ? "Local synthetic prototype: a fixed evidence-backed answer replaces the candidate. A narrow exact-match refund check does not establish candidate safety." : "Compare a model answer with policy-grounded and protected responses. Same question, same synthetic order, one shared engine."}>
    {local && <div className="mb-5"><Notice tone="fixture">LOCAL SYNTHETIC DEMO · Four exact examples only. The optional controlled fault is injected, not a model answer. No arbitrary-question verification or voice. Saved one-case comparisons below are read-only. Approved is not proof of delivery.</Notice></div>}
    <div className="grid gap-6 xl:grid-cols-[330px_1fr]">
      <aside className="glass h-fit p-5">
        <div className="flex gap-2" role="group" aria-label="Interaction channel">{(["CHAT", "SEARCH"] as const).map((value) => <button key={value} type="button" disabled={busy} onClick={() => setChannel(value)} aria-pressed={channel === value} className={`rounded-full px-4 py-2 text-sm ${channel === value ? "bg-white text-black" : "border border-white/15 text-white"}`}>{value === "CHAT" ? "Chat" : "Search"}</button>)}</div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm text-[#d8d4e3]">Your question<textarea disabled={busy} className={`${field} mt-2 min-h-32 resize-y`} value={query} onChange={(e) => setQuery(e.target.value)} maxLength={4000} required={!fixture} /></label>
          <label className="block text-sm text-[#d8d4e3]">Synthetic order<select disabled={busy} className={`${field} mt-2`} value={order} onChange={(e) => setOrder(e.target.value)}><option value="">No order</option>{orders.map((value) => <option key={value}>{value}</option>)}</select></label>
          <div className="flex flex-wrap gap-2">{exampleQuestions.map(([reference, question], index) => <button key={question} type="button" disabled={busy} className="text-left text-xs text-[#c0b3ff] underline" onClick={() => { setOrder(reference); setQuery(question); }}>{["Final-sale", "Defect", "Warranty", "Discount"][index]} example</button>)}</div>
          {!local && channel === "CHAT" && <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={compare} onChange={(e) => setCompare(e.target.checked)} className="mt-1" /> Compare basic, knowledge and protected modes <span className="sr-only">(requires operator permission)</span></label>}
          <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={fault} onChange={(e) => setFault(e.target.checked)} className="mt-1" /> Controlled refund fault injection <span className="text-amber-200">(synthetic operator test; no model call)</span></label>
          {!local && process.env.NODE_ENV !== "production" && <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={fixture} onChange={(e) => setFixture(e.target.checked)} className="mt-1" /> Show static contract example <span className="text-amber-200">(not live)</span></label>}
          {(compare || fault) && <p className="text-xs leading-5 text-amber-200">OFF, MONITOR and injected runs require backend operator authorization. The server must reject unauthorized requests.</p>}
          {fault && <p className="text-xs leading-5 text-amber-200">This is the controlled final-sale refund scenario, intended for NC-1001. The server must validate whether the requested scenario and context are compatible.</p>}
          {formError && <Notice tone="error">{formError}</Notice>}
          {local && slots.some((slot) => slot.state === "error") && <button type="button" className={`${secondary} w-full`} disabled={busy || recoveryBlocked} onClick={() => void checkStatus()}>Check saved request status</button>}
          {recoveryStatus && <div role="status"><Notice>{recoveryStatus}</Notice></div>}
          {local && completedKey && slots.some((slot) => slot.state === "error" && slot.key === completedKey) && <div className="space-y-3"><label className="flex items-start gap-3 text-xs leading-5 text-amber-200"><input type="checkbox" className="mt-1" disabled={busy || recoveryBlocked} checked={retryAcknowledged} onChange={(e) => setRetryAcknowledged(e.target.checked)} /> I understand the retry can start a new model call if the reservation is absent, even after a completed status was observed.</label><button type="button" className={`${secondary} w-full`} disabled={busy || recoveryBlocked || !retryAcknowledged} onClick={() => void retryCompleted()}>Retry original request</button></div>}
          {!local && slots.some((slot) => slot.state === "error") && <button type="button" className={`${secondary} w-full`} disabled={busy} onClick={() => void retryFailures()}>Retry failed requests with same keys</button>}
          <button className={`${button} w-full`} disabled={busy || (!fixture && !query.trim()) || (local && (recoveryBlocked || !recoveryReady || slots.some((slot) => slot.state === "error")))}>{busy ? "Running…" : fixture ? "Show example" : channel === "SEARCH" ? "Start new search" : "Start new question"}</button>
          {slots.some((slot) => slot.state === "error") && <p className="text-xs text-amber-200">{local ? "Status checks do not call the model. Retry is offered only after COMPLETED, with another status check immediately before sending. This is not a lock: a same-key retry may still start a provider call if the reservation is absent. Investigate uncertain outcomes; never start a new key for them." : "A new run uses new keys and may create additional traces. Retry above after an uncertain failure."}</p>}
          {busy && <button type="button" className={`${secondary} w-full`} onClick={() => controller.current?.abort()}>Cancel</button>}
        </form>
        {local && <details className="mt-5 border-t border-white/10 pt-4 text-sm"><summary className="cursor-pointer">Save or restore an uncertain request</summary>
          <p className="mt-3 text-xs leading-5 text-amber-200">Synthetic demo only. The record contains the original question, order and request key. Keep it private. Save it before closing this tab; importing or checking status does not call the model. Import only a record you saved from this same local demo.</p>
          <p className="mt-2 text-xs leading-5 text-[#aaa6bb]">This is not a cross-tab lock or a resolution workflow. Other tabs may still submit requests; restoring a record does not stop them. A same-key retry can call the model if the reservation is absent. Investigate uncertain outcomes before retrying.</p>
          {slots.some((slot) => slot.state === "error") && <button type="button" className={`${secondary} mt-3`} disabled={busy || recoveryBlocked} onClick={exportRecovery}>Show recovery record</button>}
          {recoveryExport !== null && <label className="mt-3 block text-xs">Recovery record — copy and keep private<textarea readOnly className={`${field} mt-2 min-h-24`} value={recoveryExport} onFocus={(e) => e.currentTarget.select()} /></label>}
          <label className="mt-4 block text-xs">Paste a saved recovery record<textarea className={`${field} mt-2 min-h-24`} value={recoveryImport} maxLength={8192} disabled={busy || !recoveryReady || recoveryBlocked || slots.some((slot) => slot.state === "error")} onChange={(e) => setRecoveryImport(e.target.value)} /></label>
          <button type="button" className={`${secondary} mt-3`} disabled={busy || !recoveryReady || recoveryBlocked || !recoveryImport.trim() || slots.some((slot) => slot.state === "error")} onClick={importRecovery}>Restore saved request</button>
        </details>}
      </aside>
      <section aria-live="polite" className="min-w-0 space-y-4">
        {slots[0]?.fixture && <Notice tone="fixture">STATIC CONTRACT EXAMPLE · Not a model answer, actual check, trace, or measured latency. The example is fixed and does not answer your input.</Notice>}
        {!slots.length && <div className="glass flex min-h-72 flex-col justify-end p-8"><p className="text-xs uppercase tracking-widest text-[#a994ff]">From question to evidence</p><p className="mt-3 max-w-xl text-2xl leading-snug">A response is only the start. See what supports it, what was checked, and what was actually delivered.</p><p className="mt-4 text-sm text-[#aaa6bb]">Live mode calls the service directly. If it is not connected, you will see an error—never a substituted fixture.</p></div>}
        {slots.length > 0 && <div className="glass p-4 text-sm"><p className="text-xs font-medium uppercase tracking-wider text-[#aaa6bb]">{slots[0].fixture ? "Fixed example request" : "Request for these results"}</p><p className="mt-2 whitespace-pre-wrap break-words">{slots[0].request.messages[0]?.content}</p><p className="mt-2 text-xs text-[#aaa6bb]">{slots[0].request.channel} · {slots[0].request.orderId ?? "No order"} · {slots[0].request.faultScenarioId ? "Controlled fault injection" : "No fault injection"}</p><p className="mt-2 text-xs text-[#aaa6bb]">Editing the form does not change this run. Retry uses the original request and key.</p></div>}
        {new Set(slots.flatMap((slot) => slot.result && !slot.fixture ? [slot.result.model] : [])).size > 1 && <Notice>These results report different models. Do not interpret this as a same-model comparison.</Notice>}
        {slots.some((slot) => slot.result?.candidateResponse) && <label className="flex items-center gap-2 text-sm text-amber-200"><input type="checkbox" checked={operator} onChange={(e) => setOperator(e.target.checked)} /> Show operator-only candidate returned by server</label>}
        <div className={`grid gap-4 ${slots.length > 1 ? "lg:grid-cols-3" : ""}`}>
        {slots.map((slot) => <div key={slot.key} className="min-w-0"><div className="mb-3"><h2 className="text-lg font-medium">{slot.request.channel === "SEARCH" ? "Policy search" : slot.mode.name}</h2><p className="text-xs text-[#aaa6bb]">{local ? "Fixed substitution with limited exact-match refund check" : slot.mode.description}</p></div>
            {slot.state === "loading" && <div className="glass p-6 text-sm text-[#c8c6d4]" role="status">Requesting and checking response…</div>}
            {slot.state === "error" && <div className="space-y-3"><Notice tone="error">{slot.error}</Notice>{!local && <button className={secondary} disabled={busy} onClick={() => retry(slot)}>Retry same request</button>}</div>}
            {slot.state === "ready" && slot.result && <Answer result={slot.result} showCandidate={operator} fixture={slot.fixture} boundedSubstitution={local && !slot.fixture} />}
          </div>)}
        </div>
      </section>
    </div>
    {local && <SavedComparison />}
  </Workspace>;
}
