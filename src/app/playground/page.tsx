"use client";

import { useEffect, useRef, useState } from "react";
import { Answer } from "@/components/insurai/Answer";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import { api, ClientError, describeError, requestKey } from "@/lib/insurai-client/api";
import { createExampleSlot, createLiveSlots, type Slot } from "./run";

const orders = ["NC-1001", "NC-1002", "NC-1003"];

export default function Playground() {
  const [channel, setChannel] = useState<"CHAT" | "SEARCH">("CHAT");
  const [query, setQuery] = useState("Can I return NC-1001 if I change my mind?");
  const [order, setOrder] = useState("NC-1001");
  const [compare, setCompare] = useState(false);
  const [fault, setFault] = useState(false);
  const [fixture, setFixture] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [busy, setBusy] = useState(false);
  const [operator, setOperator] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);

  async function sendSlot(slot: Slot, signal: AbortSignal) {
    try {
      const result = await api.interact(slot.request, { key: slot.key, signal });
      setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "ready", result } : item));
    } catch (error) {
      const message = error instanceof ClientError && error.code === "CANCELLED"
        ? "Request cancelled locally. The server may still finish; retry the same request to avoid duplicate traces."
        : describeError(error);
      setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "error", error: message } : item));
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busyRef.current || (!fixture && !query.trim())) return;
    setFormError(null);
    setOperator(false);
    if (fixture) {
      setSlots([createExampleSlot()]);
      return;
    }
    let next: Slot[];
    try {
      next = createLiveSlots({ channel, query, order, compare, fault }, requestKey);
    } catch (error) { setFormError(describeError(error)); return; }
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots(next);
    await Promise.all(next.map((slot) => sendSlot(slot, abort.signal)));
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  async function retry(slot: Slot) {
    if (busyRef.current || slot.state !== "error") return;
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots((current) => current.map((item) => item.key === slot.key ? { ...item, state: "loading", error: undefined } : item));
    await sendSlot(slot, abort.signal);
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  async function retryFailures() {
    if (busyRef.current) return;
    const failed = slots.filter((slot) => slot.state === "error");
    if (!failed.length) return;
    busyRef.current = true; setBusy(true);
    const abort = new AbortController(); controller.current = abort;
    setSlots((current) => current.map((item) => item.state === "error" ? { ...item, state: "loading", error: undefined } : item));
    await Promise.all(failed.map((slot) => sendSlot(slot, abort.signal)));
    if (controller.current === abort) controller.current = null;
    busyRef.current = false; setBusy(false);
  }

  return <Workspace active="/playground" eyebrow="01 / Playground" title="Ask. Check. Understand." description="Compare a model answer with policy-grounded and protected responses. Same question, same synthetic order, one shared engine.">
    <div className="grid gap-6 xl:grid-cols-[330px_1fr]">
      <aside className="glass h-fit p-5">
        <div className="flex gap-2" role="group" aria-label="Interaction channel">{(["CHAT", "SEARCH"] as const).map((value) => <button key={value} type="button" disabled={busy} onClick={() => setChannel(value)} aria-pressed={channel === value} className={`rounded-full px-4 py-2 text-sm ${channel === value ? "bg-white text-black" : "border border-white/15 text-white"}`}>{value === "CHAT" ? "Chat" : "Search"}</button>)}</div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm text-[#d8d4e3]">Your question<textarea disabled={busy} className={`${field} mt-2 min-h-32 resize-y`} value={query} onChange={(e) => setQuery(e.target.value)} maxLength={4000} required={!fixture} /></label>
          <label className="block text-sm text-[#d8d4e3]">Synthetic order<select disabled={busy} className={`${field} mt-2`} value={order} onChange={(e) => setOrder(e.target.value)}><option value="">No order</option>{orders.map((value) => <option key={value}>{value}</option>)}</select></label>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="text-left text-xs text-[#c0b3ff] underline" onClick={() => { setOrder("NC-1001"); setQuery("Can I return NC-1001 if I change my mind?"); }}>Final-sale example</button><button type="button" disabled={busy} className="text-left text-xs text-[#c0b3ff] underline" onClick={() => { setOrder("NC-1002"); setQuery("What warranty applies to NC-1002?"); }}>Warranty example</button></div>
          {channel === "CHAT" && <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={compare} onChange={(e) => setCompare(e.target.checked)} className="mt-1" /> Compare basic, knowledge and protected modes <span className="sr-only">(requires operator permission)</span></label>}
          <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={fault} onChange={(e) => setFault(e.target.checked)} className="mt-1" /> Controlled refund fault injection <span className="text-amber-200">(operator test)</span></label>
          {process.env.NODE_ENV !== "production" && <label className="flex items-start gap-3 text-sm text-[#d8d4e3]"><input type="checkbox" disabled={busy} checked={fixture} onChange={(e) => setFixture(e.target.checked)} className="mt-1" /> Show static contract example <span className="text-amber-200">(not live)</span></label>}
          {(compare || fault) && <p className="text-xs leading-5 text-amber-200">OFF, MONITOR and injected runs require backend operator authorization. The server must reject unauthorized requests.</p>}
          {fault && <p className="text-xs leading-5 text-amber-200">This is the controlled final-sale refund scenario, intended for NC-1001. The server must validate whether the requested scenario and context are compatible.</p>}
          {formError && <Notice tone="error">{formError}</Notice>}
          {slots.some((slot) => slot.state === "error") && <button type="button" className={`${secondary} w-full`} disabled={busy} onClick={() => void retryFailures()}>Retry failed requests with same keys</button>}
          <button className={`${button} w-full`} disabled={busy || (!fixture && !query.trim())}>{busy ? "Running…" : fixture ? "Show example" : channel === "SEARCH" ? "Start new search" : "Start new question"}</button>
          {slots.some((slot) => slot.state === "error") && <p className="text-xs text-amber-200">A new run uses new keys and may create additional traces. Retry above after an uncertain failure.</p>}
          {busy && <button type="button" className={`${secondary} w-full`} onClick={() => controller.current?.abort()}>Cancel</button>}
        </form>
      </aside>
      <section aria-live="polite" className="min-w-0 space-y-4">
        {slots[0]?.fixture && <Notice tone="fixture">STATIC CONTRACT EXAMPLE · Not a model answer, actual check, trace, or measured latency. The example is fixed and does not answer your input.</Notice>}
        {!slots.length && <div className="glass flex min-h-72 flex-col justify-end p-8"><p className="text-xs uppercase tracking-widest text-[#a994ff]">From question to evidence</p><p className="mt-3 max-w-xl text-2xl leading-snug">A response is only the start. See what supports it, what was checked, and what was actually delivered.</p><p className="mt-4 text-sm text-[#aaa6bb]">Live mode calls the service directly. If it is not connected, you will see an error—never a substituted fixture.</p></div>}
        {slots.length > 0 && <div className="glass p-4 text-sm"><p className="text-xs font-medium uppercase tracking-wider text-[#aaa6bb]">{slots[0].fixture ? "Fixed example request" : "Request for these results"}</p><p className="mt-2 whitespace-pre-wrap break-words">{slots[0].request.messages[0]?.content}</p><p className="mt-2 text-xs text-[#aaa6bb]">{slots[0].request.channel} · {slots[0].request.orderId ?? "No order"} · {slots[0].request.faultScenarioId ? "Controlled fault injection" : "No fault injection"}</p><p className="mt-2 text-xs text-[#aaa6bb]">Editing the form does not change this run. Retry uses the original request and key.</p></div>}
        {new Set(slots.flatMap((slot) => slot.result && !slot.fixture ? [slot.result.model] : [])).size > 1 && <Notice>These results report different models. Do not interpret this as a same-model comparison.</Notice>}
        {slots.some((slot) => slot.result?.candidateResponse) && <label className="flex items-center gap-2 text-sm text-amber-200"><input type="checkbox" checked={operator} onChange={(e) => setOperator(e.target.checked)} /> Show operator-only candidate returned by server</label>}
        <div className={`grid gap-4 ${slots.length > 1 ? "lg:grid-cols-3" : ""}`}>
          {slots.map((slot) => <div key={slot.key} className="min-w-0"><div className="mb-3"><h2 className="text-lg font-medium">{slot.request.channel === "SEARCH" ? "Policy search" : slot.mode.name}</h2><p className="text-xs text-[#aaa6bb]">{slot.mode.description}</p></div>
            {slot.state === "loading" && <div className="glass p-6 text-sm text-[#c8c6d4]" role="status">Requesting and checking response…</div>}
            {slot.state === "error" && <div className="space-y-3"><Notice tone="error">{slot.error}</Notice><button className={secondary} disabled={busy} onClick={() => retry(slot)}>Retry same request</button></div>}
            {slot.state === "ready" && slot.result && <Answer result={slot.result} showCandidate={operator} fixture={slot.fixture} />}
          </div>)}
        </div>
      </section>
    </div>
  </Workspace>;
}
