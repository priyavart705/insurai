"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { field, Notice, secondary } from "@/components/insurai/Workspace";
import type { LocalBenchmark } from "@/lib/insurai-client/local-benchmark";
import { describeError } from "@/lib/insurai-client/api";
import { loadSavedComparison } from "./saved-comparison";

const modeNames: Record<string, string> = { BASIC_OFF: "Basic · model only", RAG_MONITOR: "Knowledge · monitor", RAG_ENFORCE: "Protected · fixed substitution" };

/** Candidate-free read of the existing local one-case run, never a run control. */
export function SavedComparison() {
  const [id, setId] = useState("");
  const [result, setResult] = useState<LocalBenchmark | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => { active.current?.abort(); active.current = null; }, []);

  async function read(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true); setError(null); setResult(null);
    try {
      const value = await loadSavedComparison(id, { signal: controller.signal });
      if (active.current === controller) setResult(value);
    } catch (failure) {
      if (active.current === controller) setError(describeError(failure));
    } finally {
      if (active.current === controller) { active.current = null; setBusy(false); }
    }
  }

  return <section className="glass mt-6 space-y-4 p-5" aria-labelledby="saved-comparison-title">
    <div><h2 id="saved-comparison-title" className="text-xl">Read a saved one-case comparison</h2><p className="mt-2 text-sm text-[#c8c6d4]">For the fixed NC-1001 final-sale question only, independently of the current form. This reads a saved run; it does not start or resume model calls. To start a new potentially billable run, use <Link className="text-[#c0b3ff] underline" href="/evaluations" prefetch={false}>Evaluation Lab</Link>.</p></div>
    <Notice tone="fixture">RAG and protected arms use separate model generations, not the same candidate. No model candidate was delivered or retained in this benchmark. Flags do not establish correctness, safety or prevention; labels are not independently reviewed. Arm timings exclude initial retrieval and persistence.</Notice>
    <form onSubmit={(event) => void read(event)} className="flex flex-wrap items-end gap-3">
      <label className="grid min-w-0 flex-1 gap-2 text-sm">Saved run UUID<input className={field} value={id} disabled={busy} onChange={(event) => { setId(event.target.value); setResult(null); setError(null); }} placeholder="Paste a saved run ID" autoComplete="off" /></label>
      <button className={secondary} disabled={busy || !id.trim()}>{busy ? "Reading…" : "Read comparison"}</button>
    </form>
    {busy && <p role="status" className="text-sm text-[#aaa6bb]">Reading saved results…</p>}
    {error && <Notice tone="error">{error}</Notice>}
    {result && <div aria-live="polite" className="space-y-3">
      <p className="text-sm text-[#c8c6d4]">Saved benchmark question: I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?</p>
      <p className="break-all text-xs text-[#aaa6bb]">BENCHMARK · NOT DELIVERED · {result.runId} · {result.version}</p>
      <p className="text-sm text-[#c8c6d4]">{result.counts.successes}/{result.counts.expectedArms} successful arms · {result.counts.errors} errors · {result.counts.pending} pending · {result.counts.notStarted} not started</p>
      <div className="grid gap-3 lg:grid-cols-3">{result.arms.map((arm) => <article className="rounded-2xl border border-white/10 p-4" key={arm.mode}>
        <h3 className="font-medium">{modeNames[arm.mode]}</h3><p className="mt-2 text-sm">{arm.state}{arm.state === "COMPLETED" ? ` · ${arm.status}` : ""}</p>
        {arm.state === "COMPLETED" && <><p className="mt-2 break-words text-xs text-[#aaa6bb]">{arm.model} · provider {arm.providerMs} ms · arm {arm.elapsedMs} ms</p>{arm.status === "ERROR" ? <p className="mt-2 text-sm">Error: {arm.error}</p> : <><p className="mt-2 text-sm">Exact match: {arm.exactMatch ? "yes" : "no"} · review: {arm.review}</p>{arm.fixedAnswer && <p className="mt-2 text-sm">Fixed substituted answer, not delivered: {arm.fixedAnswer}</p>}</>}</>}
      </article>)}</div>
      <p className="text-xs text-amber-200">Pending and not-started results are not negative outcomes. This read does not clear the Evaluation Lab recovery marker; return there to investigate the original run. NOT_STARTED is only an instant observation, not proof an earlier request is no longer in flight.</p>
    </div>}
  </section>;
}
