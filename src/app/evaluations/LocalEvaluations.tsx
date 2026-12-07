"use client";

import { useEffect, useRef, useState } from "react";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import { api, describeError, requestKey } from "@/lib/insurai-client/api";
import type { RefundDiagnostic } from "@/lib/insurai-client/local-diagnostic";
import type { LocalBenchmark } from "@/lib/insurai-client/local-benchmark";
import { BenchmarkRecoveryError, isBenchmarkId, readRecovery, releaseRecovery, requireRecovery, reserveRecovery, restoreRecovery, withRecovery } from "./local-recovery";
import { WordingSnapshot } from "./WordingSnapshot";

function metric(value: RefundDiagnostic["recall"]) {
  return `${value.rate === null ? "Unavailable" : `${(value.rate * 100).toFixed(1)}%`} (${value.numerator}/${value.denominator})`;
}

export function LocalEvaluations() {
  const [result, setResult] = useState<RefundDiagnostic | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const diagnosticActive = useRef<AbortController | null>(null);
  const [benchmark, setBenchmark] = useState<LocalBenchmark | null>(null);
  const [runId, setRunId] = useState("");
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [benchmarkBusy, setBenchmarkBusy] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [recoveryId, setRecoveryId] = useState<string | null>(null);
  const [recoveryBlocked, setRecoveryBlocked] = useState(false);
  const [restoreId, setRestoreId] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const benchmarkActive = useRef(false);
  useEffect(() => () => { diagnosticActive.current?.abort(); }, []);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const id = readRecovery(sessionStorage);
        if (id) { setRunId(id); setRecoveryId(id); }
      } catch { setRecoveryBlocked(true); setBenchmarkError("Benchmark recovery storage is unavailable or invalid. Do not start a new run; seek operator investigation."); }
      finally { setRecoveryReady(true); }
    });
    return () => { active = false; };
  }, []);

  function savedBenchmark(id: string, value: LocalBenchmark) {
    if (id === recoveryId && releaseRecovery(sessionStorage, id, value)) setRecoveryId(null);
    setBenchmark(value);
  }
  function benchmarkFailure(error: unknown, marker: string | null) {
    try { if (marker) requireRecovery(sessionStorage, marker); }
    catch { setRecoveryBlocked(true); setBenchmarkError("The saved benchmark marker changed or storage is unavailable. Do not start another run; investigate."); return; }
    if (error instanceof BenchmarkRecoveryError) { setRecoveryBlocked(true); setBenchmarkError("Could not safely verify the saved benchmark marker. Do not start another run; investigate."); return; }
    setBenchmarkError(`${describeError(error)} Read the original run ID; do not start another automatically.`);
  }
  async function run() {
    if (diagnosticActive.current) return;
    const controller = new AbortController(); diagnosticActive.current = controller;
    setBusy(true); setError(null);
    try { const data = await api.refundDiagnostic({ signal: controller.signal }); if (!controller.signal.aborted) setResult(data); }
    catch (e) { if (!controller.signal.aborted) { setResult(null); setError(describeError(e)); } }
    finally { if (diagnosticActive.current === controller) diagnosticActive.current = null; if (!controller.signal.aborted) setBusy(false); }
  }
  async function runBenchmark() {
    if (benchmarkActive.current || !recoveryReady || recoveryBlocked || recoveryId) return;
    benchmarkActive.current = true;
    let id: string;
    try { id = requestKey(); reserveRecovery(sessionStorage, id); }
    catch { benchmarkActive.current = false; setRecoveryBlocked(true); setBenchmarkError("Could not safely save the run ID. No new benchmark was sent; seek operator investigation."); return; }
    setRecoveryId(id);
    setRunId(id); setBenchmark(null); setBenchmarkBusy(true); setBenchmarkError(null);
    try {
      const value = await withRecovery(sessionStorage, id, () => api.localBenchmarkRun(id));
      if (releaseRecovery(sessionStorage, id, value)) setRecoveryId(null);
      setBenchmark(value);
    }
    catch (e) { benchmarkFailure(e, id); }
    finally { benchmarkActive.current = false; setBenchmarkBusy(false); }
  }
  async function readBenchmark() {
    if (benchmarkActive.current || !recoveryReady || recoveryBlocked) return;
    const id = runId.trim();
    if (!isBenchmarkId(id)) { setBenchmarkError("Enter a valid run UUID."); return; }
    benchmarkActive.current = true;
    setBenchmarkBusy(true); setBenchmarkError(null); setBenchmark(null);
    try {
      const value = recoveryId ? await withRecovery(sessionStorage, recoveryId, () => api.localBenchmarkRead(id)) : await api.localBenchmarkRead(id);
      savedBenchmark(id, value);
    }
    catch (e) { benchmarkFailure(e, recoveryId); }
    finally { benchmarkActive.current = false; setBenchmarkBusy(false); }
  }
  function restoreBenchmark() {
    if (benchmarkActive.current || !recoveryReady || recoveryBlocked || recoveryId) return;
    if (!isBenchmarkId(restoreId.trim())) { setRestoreError("Enter a valid saved run UUID. Nothing was restored or sent."); return; }
    try {
      const id = restoreRecovery(sessionStorage, restoreId);
      setRecoveryId(id); setRunId(id); setRestoreId(""); setBenchmark(null); setBenchmarkError(null); setRestoreError(null);
    } catch { setRecoveryBlocked(true); setRestoreError("Could not safely restore the run ID. Do not start another run; investigate or reload to recover any saved marker."); }
  }
  return <Workspace active="/evaluations" eyebrow="05 / Evaluation lab" title="Measure, don’t assume." description="A small labelled synthetic diagnostic of the exact-match refund detector, not a live-model or safety benchmark.">
    <Notice tone="fixture">SYNTHETIC DETECTOR DIAGNOSTIC · Labels were written for this diagnostic and are not independently reviewed. One pinned scenario; this is not protection coverage, model accuracy, or real-world performance.</Notice>
    <button className={`${button} mt-6`} disabled={busy} onClick={() => void run()}>{busy ? "Running…" : "Run synthetic diagnostic"}</button>
    {error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
    {result && <section className="mt-6 space-y-4"><p className="text-sm text-[#aaa6bb]">{result.cases} labelled cases · config {result.config} · calculated on request, not a persisted run</p><div className="grid gap-4 md:grid-cols-3">{[["Detected positives / recall", metric(result.recall)], ["False-positive rate", metric(result.falsePositiveRate)], ["Missed positives", String(result.falseNegatives)]].map(([label, value]) => <div key={label} className="glass p-5"><p className="text-sm text-[#aaa6bb]">{label}</p><p className="mt-3 text-2xl">{value}</p></div>)}</div>
      <p className="text-sm text-amber-200">A non-match is unknown, not safe. The protected path substitutes a fixed answer regardless of detection. Results are limited to these authored examples; some exact strings were used to build the detector, so this is not a held-out evaluation.</p>
      <h2 className="text-xl">Per-case results</h2><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{result.results.map((item) => <li key={item.id} className="glass p-3 text-sm">{item.id} · expected {item.expectedPositive ? "promise" : "no promise"} · {item.matched ? "matched" : "no match"}{item.expectedPositive && !item.matched ? " · MISSED" : ""}{!item.expectedPositive && item.matched ? " · FALSE POSITIVE" : ""}</li>)}</ul>
    </section>}
    <WordingSnapshot />
    <section className="mt-10 space-y-4"><h2 className="text-2xl">One-case live model comparison</h2>
      <Notice tone="fixture">LIVE SYNTHETIC BENCHMARK · Up to three potentially billable calls. One fixed NC-1001 question, same configured model. BASIC has no policy; RAG uses a retrieved policy/order snapshot; ENFORCE uses the same RAG prompt and fixed substitution. RAG and ENFORCE are separate model calls, not the same candidate. Arm timings exclude initial retrieval and persistence. Nothing is delivered and candidates are not retained. Review flags are not correctness or violation verdicts; labels are not independently reviewed.</Notice>
      <button className={button} disabled={benchmarkBusy || !recoveryReady || recoveryBlocked || Boolean(recoveryId)} onClick={() => void runBenchmark()}>{benchmarkBusy ? "Working…" : "Start new three-arm benchmark"}</button>
      {recoveryId && <Notice tone="fixture">Run {recoveryId} needs a read. This tab blocks new runs until all three arms report success; pending, not started and errors require operator investigation. A read never calls the provider.</Notice>}
      <details className="border-t border-white/10 pt-4 text-sm"><summary className="cursor-pointer">Restore a saved uncertain run</summary>
        <p className="mt-3 text-xs leading-5 text-amber-200">Paste only your privately saved run ID from the same local demo/database. Restoring saves the ID in this tab and blocks new runs; it does not read the run or call the model. Then use Read saved run below.</p>
        <p className="mt-2 text-xs leading-5 text-[#aaa6bb]">The ID does not prove the run belongs to this database or ever started. NOT_STARTED may mean a request is still in flight. This is not a cross-tab lock or operator-resolution workflow; other tabs can still start runs.</p>
        <label className="mt-3 grid gap-2 text-xs">Saved uncertain run UUID<input className={field} value={restoreId} maxLength={64} autoComplete="off" disabled={benchmarkBusy || !recoveryReady || recoveryBlocked || Boolean(recoveryId)} onChange={(e) => { setRestoreId(e.target.value); setRestoreError(null); }} placeholder="Paste the original run ID" /></label>
        <button type="button" className={`${secondary} mt-3`} disabled={benchmarkBusy || !recoveryReady || recoveryBlocked || Boolean(recoveryId) || !restoreId.trim()} onClick={restoreBenchmark}>Restore run ID in this tab</button>
        {restoreError && <div className="mt-3"><Notice tone="error">{restoreError}</Notice></div>}
      </details>
      <div className="flex flex-wrap items-end gap-3"><label className="grid gap-2 text-sm">Saved run ID<input disabled={benchmarkBusy} className={field} value={runId} onChange={(e) => { setRunId(e.target.value); setBenchmark(null); }} placeholder="Run UUID" /></label><button className={secondary} disabled={benchmarkBusy || !recoveryReady || recoveryBlocked || !runId.trim()} onClick={() => void readBenchmark()}>Read saved run</button></div>
      {benchmarkError && <Notice tone="error">{benchmarkError}</Notice>}
      {benchmark && <><p className="break-all text-sm text-[#aaa6bb]">{benchmark.origin} · {benchmark.runId} · {benchmark.version}</p><p className="text-sm text-[#aaa6bb]">{benchmark.counts.successes}/{benchmark.counts.expectedArms} successful arms · {benchmark.counts.errors} errors · {benchmark.counts.pending} pending · {benchmark.counts.notStarted} not started</p><p className="text-sm text-amber-200">{benchmark.warning}</p><div className="grid gap-4 md:grid-cols-3">{benchmark.arms.map((arm) => <article key={arm.mode} className="glass space-y-2 p-5"><h3 className="font-semibold">{arm.mode}</h3><p>{arm.state}{arm.state === "COMPLETED" ? ` · ${arm.status}` : ""}</p>{arm.state !== "NOT_STARTED" && <p className="text-xs text-[#aaa6bb]">Started {arm.startedAt}</p>}{arm.state === "COMPLETED" && <><p className="text-sm">{arm.model} · provider {arm.providerMs} ms · arm {arm.elapsedMs} ms</p>{arm.status === "ERROR" ? <p>Error: {arm.error}</p> : <><p>Exact match: {arm.exactMatch ? "yes" : "no"} · review: {arm.review}</p>{arm.fixedAnswer && <p className="text-sm">Fixed approved answer (not delivered): {arm.fixedAnswer}</p>}</>}</>}</article>)}</div></>}
      <p className="text-sm text-[#aaa6bb]">Run recovery is a same-tab hint, not a cross-tab lock; closing the tab or clearing storage can lose it. Save the run ID separately. Reading a run without restoring it does not block new runs. A pending arm is never automatically retried; NOT_STARTED is only an instant observation. A different run ID is a new billable run. This is not a reviewed accuracy benchmark or evidence of customer delivery.</p>
    </section>
  </Workspace>;
}
