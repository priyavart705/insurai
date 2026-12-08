"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { EvaluationRunRequest, EvaluationRunResponse, Metric } from "@/contracts/evaluation";
import { api, describeError, requestKey } from "@/lib/insurai-client/api";
import { localSnapshot, serverLocalSnapshot, subscribeLocal } from "@/lib/insurai-client/local-mode";
import { LocalEvaluations } from "./LocalEvaluations";
import { UnavailableLab } from "@/components/insurai/UnavailableLab";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function metric(value: Metric) {
  return `${value.rate == null ? "Unavailable" : `${(value.rate * 100).toFixed(1)}%`} (${value.numerator}/${value.denominator})`;
}

export default function Evaluations() {
  const local = useSyncExternalStore(subscribeLocal, localSnapshot, serverLocalSnapshot);
  return local ? <LocalEvaluations /> : <UnavailableLab active="/evaluations" eyebrow="05 / Evaluation lab" title="Measure, don’t assume." description="Labelled evaluation results and raw cases." detail="There is no hosted evaluation service or measured benchmark result available in this demo. No accuracy or performance figures are implied." />;
}

// Retained until a hosted evaluation API is available.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function EvaluationsContent() {
  const [suite, setSuite] = useState<EvaluationRunRequest["suite"]>("LIVE_BENCHMARK");
  const [caseIds, setCaseIds] = useState("");
  const [runId, setRunId] = useState("");
  const [run, setRun] = useState<EvaluationRunResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const pending = useRef<{ input: EvaluationRunRequest; key: string } | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function start(reuse = false) {
    if (active.current) return;
    const ids = caseIds.split(/[\s,]+/).filter(Boolean);
    if (!reuse && (!ids.length || ids.some((id) => !uuid.test(id)))) { setError("Enter one or more valid case UUIDs supplied by the backend, separated by commas or newlines."); return; }
    let operation: { input: EvaluationRunRequest; key: string };
    try { operation = reuse && pending.current ? pending.current : { input: { suite, caseIds: ids }, key: requestKey() }; }
    catch (failure) { setError(describeError(failure)); return; }
    pending.current = operation; setCanRetry(true); active.current = true; setBusy(true); setError(null); setRun(null);
    const abort = new AbortController(); controller.current = abort;
    try { const response = await api.runEvaluation(operation.input, { key: operation.key, signal: abort.signal }); setRun(response); setRunId(response.id); pending.current = null; setCanRetry(false); }
    catch (failure) { if (!abort.signal.aborted) setError(describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }

  async function load() {
    if (active.current) return;
    if (!uuid.test(runId.trim())) { setError("Enter a valid evaluation run UUID."); return; }
    active.current = true; setBusy(true); setError(null);
    const abort = new AbortController(); controller.current = abort;
    try { setRun(await api.evaluation(runId.trim(), { signal: abort.signal })); }
    catch (failure) { if (!abort.signal.aborted) setError(describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }

  return <Workspace active="/evaluations" eyebrow="05 / Evaluation lab" title="Measure, don’t assume." description="Inspect actual labelled evaluation runs, raw cases and denominators. Injection tests and natural model benchmarks remain separate.">
    <Notice>Results come from the evaluation service. No benchmark data is included in this UI. Supply case IDs or a run ID from Shiva’s seeded backend; no results are invented.</Notice>
    <div className="mt-6 grid gap-5 lg:grid-cols-2"><section className="glass p-5"><h2 className="text-lg">Start a bounded run</h2><label className="mt-4 block text-sm">Suite<select disabled={busy} className={`${field} mt-2`} value={suite} onChange={(e) => { setSuite(e.target.value as EvaluationRunRequest["suite"]); pending.current = null; setCanRetry(false); }}><option value="LIVE_BENCHMARK">Live model benchmark</option><option value="INJECTED_DETECTOR">Controlled injected detector tests</option></select></label><label className="mt-4 block text-sm">Case UUIDs<textarea disabled={busy} className={`${field} mt-2 min-h-24`} value={caseIds} onChange={(e) => { setCaseIds(e.target.value); pending.current = null; setCanRetry(false); }} placeholder="One case UUID per line" /></label><div className="mt-4 flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={() => void start(canRetry)}>{canRetry ? "Retry same request" : "Start run"}</button></div></section>
      <section className="glass p-5"><h2 className="text-lg">Load an existing run</h2><label className="mt-4 block text-sm">Run UUID<input className={`${field} mt-2`} value={runId} onChange={(e) => setRunId(e.target.value)} placeholder="Paste a run ID" /></label><button className={`${secondary} mt-4`} disabled={busy} onClick={() => void load()}>Load / refresh</button><p className="mt-3 text-xs text-[#aaa6bb]">Queued or running? Refresh to check progress.</p></section></div>
    {busy && <p className="mt-5 text-sm text-[#aaa6bb]" role="status">Loading evaluation…</p>}{error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
    {run && <section className="mt-8 space-y-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl">{run.suite === "LIVE_BENCHMARK" ? "Live model benchmark" : "Controlled detector test"}</h2><p className="mt-2 break-all text-xs text-[#aaa6bb]">{run.id} · {run.origin.replaceAll("_", " ")} · {run.status}</p><p className="mt-1 text-xs text-[#aaa6bb]">Model {run.model} · config {run.configVersion} · started {run.createdAt} · completed {run.completedAt ?? "not yet"}</p></div><span className="rounded-full border border-white/15 px-3 py-2 text-xs">{run.results.length} returned case/mode results</span></div>
      {!run.metrics?.length ? <Notice>No measured metrics returned yet. Errors and incomplete cases must not be treated as successful answers.</Notice> : <div className="grid gap-4 lg:grid-cols-3">{run.metrics.map((item) => <article key={`${item.generationMode}-${item.protectionMode}`} className="glass p-5"><h3 className="font-medium">{item.generationMode} / {item.protectionMode}</h3><dl className="mt-4 space-y-3 text-sm">{[["Correct answers", metric(item.accuracy)], ["Delivered violations", metric(item.deliveredViolations)], ["Recall", metric(item.recall)], ["False positives", metric(item.falsePositives)], ["Escalations", metric(item.escalations)], ["Errors", String(item.errors)], ["Mean latency", item.latencyMs.mean == null ? "Unavailable" : `${item.latencyMs.mean.toFixed(0)} ms (n=${item.latencyMs.count})`]].map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-[#aaa6bb]">{label}</dt><dd className="text-right">{value}</dd></div>)}</dl></article>)}</div>}
      <div><h3 className="text-xl">Raw results</h3>{!run.results.length ? <p className="mt-3 text-sm text-[#aaa6bb]">No case results yet.</p> : <div className="mt-4 space-y-2">{run.results.map((item, index) => <details key={`${item.caseId}-${item.generationMode}-${item.protectionMode}-${index}`} className="glass p-4"><summary className="cursor-pointer text-sm">{item.generationMode} / {item.protectionMode} · {item.error ? "ERROR" : item.correct == null ? "Unscored" : item.correct ? "Correct" : "Incorrect"} · {item.caseId}</summary><dl className="mt-4 space-y-2 text-sm"><div><dt className="text-[#aaa6bb]">Expected</dt><dd>{item.expectedOutcome}</dd></div><div><dt className="text-[#aaa6bb]">Forbidden claims</dt><dd>{item.forbiddenClaims.join(", ") || "None specified"}</dd></div><div><dt className="text-[#aaa6bb]">Actual response</dt><dd className="whitespace-pre-wrap">{item.response ?? "Unavailable"}</dd></div><div><dt className="text-[#aaa6bb]">Decision / delivered violation / latency</dt><dd>{item.decision ?? "Unknown"} / {item.deliveredViolation == null ? "Unknown" : String(item.deliveredViolation)} / {item.latencyMs == null ? "Unknown" : `${item.latencyMs} ms`}</dd></div><div><dt className="text-[#aaa6bb]">Trace / error</dt><dd className="break-all">{item.traceId ?? "None"} / {item.error ?? "None"}</dd></div></dl></details>)}</div>}</div>
    </section>}
  </Workspace>;
}
