"use client";

import { useEffect, useRef, useState } from "react";
import { Sources } from "@/components/insurai/Answer";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { HostedRequest, HostedResponse } from "@/contracts/hosted";
import { localExampleQuestions } from "@/lib/insurai-client/local-interaction";
import { BrowserSpeech } from "./BrowserSpeech";
import { fixedSpeechText } from "./speech-safety";
import { JourneyNext } from "@/components/JourneyNav";
import { BeforeAfter } from "@/components/BeforeAfter";

type Pending = { key: string; input: HostedRequest };
const storageKey = "insurai-hosted-pending-v1";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validResponse(value: unknown): value is HostedResponse {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as HostedResponse;
  return typeof result.traceId === "string" && uuid.test(result.traceId) && ["UNVERIFIED_CANDIDATE", "FIXED_DEMO_ANSWER", "SAFE_ESCALATION"].includes(result.kind) && typeof result.text === "string" && result.text.trim().length > 0 && result.text.length <= 12000 && ["NOT_REQUESTED", "MATCHED", "NO_MATCH", "INCOMPLETE", "CONFLICT"].includes(result.retrieval) && (result.kind === "UNVERIFIED_CANDIDATE" ? typeof result.model === "string" && !!result.model.trim() && result.model.length <= 256 : result.model === null) && typeof result.latencyMs === "number" && Number.isFinite(result.latencyMs) && result.latencyMs >= 0 && Array.isArray(result.sources) && result.sources.length <= 20 && result.sources.every((source) => source && typeof source.id === "string" && typeof source.documentId === "string" && typeof source.version === "string" && typeof source.section === "string" && typeof source.excerpt === "string" && typeof source.effectiveAt === "string");
}

async function post(path: string, data: unknown, key?: string) {
  const response = await fetch(`/api/insurai/hosted/${path}`, { method: "POST", headers: { "content-type": "application/json", "x-insurai-request": "1", ...(key ? { "Idempotency-Key": key } : {}) }, body: JSON.stringify(data), cache: "no-store" });
  const body: unknown = await response.json().catch(() => null);
  return { response, body };
}

export function HostedPlayground() {
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [question, setQuestion] = useState<string>(localExampleQuestions[0][1]);
  const [order, setOrder] = useState("NC-1001");
  const [channel, setChannel] = useState<"CHAT" | "SEARCH">("CHAT");
  const [mode, setMode] = useState<HostedRequest["mode"]>("RAG");
  const [pending, setPending] = useState<Pending | null>(null);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [result, setResult] = useState<HostedResponse | null>(null);
  const [resultRequest, setResultRequest] = useState<HostedRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speechStatus, setSpeechStatus] = useState("No speech played.");
  const [speechListening, setSpeechListening] = useState(false);
  const lock = useRef(false);

  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
    if (!active) return;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const item = JSON.parse(saved) as Pending;
        if (!item || !uuid.test(item.key) || !item.input || typeof item.input.question !== "string") throw new Error("Invalid saved request");
        setPending(item);
      }
      setRecoveryReady(true);
    } catch { setError("Request recovery storage is unavailable or invalid. Do not start another request; investigate this tab."); }
    });
    return () => { active = false; };
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      const { response } = await post("login", { password });
      setPassword("");
      if (!response.ok) throw new Error(response.status === 429 ? "Too many sign-in attempts. Wait 15 minutes." : response.status === 401 ? "Incorrect demo password." : "Sign-in unavailable. Check the demo configuration and database.");
      setSignedIn(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Sign-in unavailable."); }
    finally { lock.current = false; setBusy(false); }
  }

  async function run(item: Pending, firstAttempt = false) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null); setResult(null); window.speechSynthesis?.cancel(); setSpeechStatus("No speech played.");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch("/api/insurai/hosted/interact", { method: "POST", headers: { "content-type": "application/json", "x-insurai-request": "1", "Idempotency-Key": item.key }, body: JSON.stringify(item.input), cache: "no-store", signal: controller.signal });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = body && typeof body === "object" && "error" in body && body.error && typeof body.error === "object" && "message" in body.error && typeof body.error.message === "string" ? body.error.message : "Request failed. Keep the original key and investigate.";
        const code = body && typeof body === "object" && "error" in body && body.error && typeof body.error === "object" && "code" in body.error ? body.error.code : null;
        // Only a first-attempt rejection proves there wasn't an earlier uncertain call.
        if (firstAttempt && (code === "INVALID" || code === "LIMITED" || code === "FORBIDDEN" || (code === "UNAUTHORIZED" && response.status === 401))) {
          sessionStorage.removeItem(storageKey); setPending(null);
        }
        if (response.status === 401) setSignedIn(false);
        throw new Error(message);
      }
      if (!validResponse(body)) throw new Error("Unexpected response. Keep the original request key and investigate.");
      sessionStorage.removeItem(storageKey); setPending(null); setResult(body); setResultRequest(item.input);
    } catch (e) { setError(controller.signal.aborted ? "Request timed out. Its outcome is uncertain; keep the original key." : e instanceof Error ? e.message : "Request outcome is uncertain. Keep the original key."); }
    finally { clearTimeout(timer); lock.current = false; setBusy(false); }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || pending || speechListening || !recoveryReady || !question.trim()) return;
    const input: HostedRequest = { channel, mode, question: question.trim(), ...(order ? { orderId: order as HostedRequest["orderId"] } : {}) };
    const item = { key: crypto.randomUUID(), input };
    try { sessionStorage.setItem(storageKey, JSON.stringify(item)); setPending(item); }
    catch { setError("Cannot save the request key. No request was sent."); return; }
    void run(item, true);
  }

  async function logout() {
    try { const { response } = await post("logout", {}); if (!response.ok) throw new Error("Logout failed"); } catch { setError("Could not sign out on the server; close the browser and try again."); return; }
    window.speechSynthesis?.cancel(); setSpeechStatus("No speech played.");
    setSignedIn(false); setResult(null); setResultRequest(null); setSpeechListening(false);
  }

  const speechText = result && resultRequest ? fixedSpeechText(resultRequest, result) : null;
  function speak() {
    if (!speechText || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) { setSpeechStatus("Playback unavailable; no unverified model answer will be spoken."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.onstart = () => setSpeechStatus("Playing fixed example locally…");
    utterance.onend = () => setSpeechStatus("Local playback ended; this does not confirm anyone heard it.");
    utterance.onerror = () => setSpeechStatus("Playback failed or was interrupted.");
    window.speechSynthesis.speak(utterance);
  }

  return <Workspace active="/playground" eyebrow="03 / Live demo · Playground" title="Ask. Check. Understand." description="A restricted synthetic demo for free-text questions, policy search and evidence-backed examples.">
    <div className="journey-demo-guide mb-6">
      <p className="journey-kicker">03 / SEE IT WORK · PRESENTER GUIDED</p>
      <BeforeAfter />
      <h2 className="mt-8 text-2xl tracking-tight">Try the difference</h2>
      <p className="mt-3 text-sm leading-6 text-[#d7d5e2]">After signing in, choose Chat, select <strong>Final-sale</strong> and run <strong>Basic</strong>. Then, without changing the question or order, select <strong>Protected</strong> and ask again. Results appear one at a time; compare what each actually says. Basic may answer correctly too.</p>
      <ol className="mt-4 grid gap-3 text-sm leading-6 text-[#d7d5e2] md:grid-cols-2">
        <li><strong className="text-white">Basic.</strong> A live model answer without policy retrieval; output is unverified and may vary.</li>
        <li><strong className="text-white">Protected.</strong> A fixed answer with a policy source for this exact example; no model call.</li>
      </ol>
      <p className="mt-3 text-sm leading-6 text-[#d7d5e2]">Also try <strong>Knowledge + Warranty</strong> for a live model answer with sources. Citations do not verify the answer.</p>
      <p className="mt-3 text-xs leading-5 text-[#aaa6bb]">Optional browser speech uses chat, not Vapi. Only exact fixed responses can be played. Requests run only when you press Ask.</p>
    </div>
    {!signedIn ? <form className="glass max-w-md space-y-4 p-6" onSubmit={login}><h2 className="text-lg font-medium">Demo operator sign-in</h2><label className="block text-sm">Demo password<input className={`${field} mt-2`} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={1024} /></label><button className={button} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>{error && <Notice tone="error">{error}</Notice>}</form> : <div className="grid gap-6 xl:grid-cols-[330px_1fr]">
      <aside className="glass h-fit p-5"><div className="flex items-center justify-between"><h2 className="font-medium">Synthetic operator</h2><button className="text-xs text-[#c0b3ff] underline" type="button" disabled={busy} onClick={() => void logout()}>Sign out</button></div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-sm">Channel<select className={`${field} mt-2`} value={channel} disabled={busy || !!pending} onChange={(e) => { const next = e.target.value as "CHAT" | "SEARCH"; setChannel(next); if (next === "SEARCH" && mode === "BASIC") setMode("RAG"); }}><option value="CHAT">Chat</option><option value="SEARCH">Search</option></select></label>
          <label className="block text-sm">Mode<select className={`${field} mt-2`} value={mode} disabled={busy || !!pending} onChange={(e) => setMode(e.target.value as HostedRequest["mode"])}>{channel === "CHAT" && <option value="BASIC">Basic — unverified model</option>}<option value="RAG">Knowledge — unverified model + sources</option><option value="PROTECTED">Protected — fixed examples only</option></select></label>
          <details className="rounded-xl border border-white/10 p-3 text-sm"><summary className="cursor-pointer">Optional browser speech input</summary><p className="my-3 text-xs leading-5 text-[#aaa6bb]">Your browser or its speech provider may process audio. Review the transcript before submitting. Speech uses chat, not Vapi or a voice trace.</p><BrowserSpeech disabled={busy || !!pending} onTranscript={(text) => setQuestion(text.slice(0, 2000))} onListeningChange={setSpeechListening} /></details>
          <label className="block text-sm">Your synthetic question<textarea className={`${field} mt-2 min-h-32`} value={question} maxLength={2000} disabled={busy || !!pending} onChange={(e) => setQuestion(e.target.value)} required /></label>
          <label className="block text-sm">Synthetic order<select className={`${field} mt-2`} value={order} disabled={busy || !!pending} onChange={(e) => setOrder(e.target.value)}><option value="">No order</option>{["NC-1001", "NC-1002", "NC-1003"].map((id) => <option key={id}>{id}</option>)}</select></label>
          <div className="flex flex-wrap gap-2">{localExampleQuestions.map(([reference, example], index) => <button key={example} type="button" disabled={busy || !!pending} className="text-left text-xs text-[#c0b3ff] underline" onClick={() => { setOrder(reference); setQuestion(example); }}>{["Final-sale", "Defect", "Warranty", "Discount"][index]} example</button>)}</div>
          <button className={`${button} w-full`} disabled={busy || !!pending || speechListening || !recoveryReady || !question.trim()}>{busy ? "Working…" : "Ask"}</button>
        </form>
        {pending && <div className="mt-4 space-y-3"><Notice tone="fixture">A request is unresolved. Keep this tab open. Retrying the original key replays a completed result or reports pending, but if no reservation exists it can start the original call. Investigate first if its outcome is uncertain.</Notice><p className="break-all text-xs text-[#aaa6bb]">Key: {pending.key}</p><p className="whitespace-pre-wrap break-words text-xs text-[#aaa6bb]">{pending.input.question}</p><button type="button" className={`${secondary} w-full`} disabled={busy} onClick={() => void run(pending)}>Check / retry original request</button></div>}
        {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
      </aside>
      <section aria-live="polite" className="min-w-0">{result ? <article className="glass p-6"><p className="text-xs font-medium uppercase tracking-wider text-amber-200">{result.kind === "UNVERIFIED_CANDIDATE" ? "Unverified model output · operator only" : result.kind === "FIXED_DEMO_ANSWER" ? "Fixed synthetic example · evidence checked" : "Safe escalation · no verified answer"}</p>{resultRequest && <div className="mt-4 rounded-xl border border-white/10 p-3 text-xs text-[#aaa6bb]"><p>Question for this result · {resultRequest.channel} · {resultRequest.mode} · {resultRequest.orderId ?? "No order"}</p><p className="mt-2 whitespace-pre-wrap break-words text-[#ded8ca]">{resultRequest.question}</p></div>}<p className="mt-5 whitespace-pre-wrap break-words leading-7">{result.text}</p>{speechText && <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" className={secondary} disabled={speechListening} onClick={speak}>Play fixed example</button><button type="button" className={secondary} onClick={() => { window.speechSynthesis?.cancel(); setSpeechStatus("Playback stopped."); }}>Stop playback</button><span className="text-xs text-[#aaa6bb]">{speechStatus}</span></div>}<div className="mt-6 border-t border-white/10 pt-4"><h3 className="mb-2 text-xs uppercase tracking-wider text-[#aaa6bb]">Policy sources · {result.retrieval.replaceAll("_", " ")}</h3><Sources sources={result.sources} /><p className="mt-3 text-xs text-[#aaa6bb]">Search is best-effort and citations do not verify the model answer.</p></div><p className="mt-5 break-all text-xs text-[#aaa6bb]">Trace {result.traceId} · {result.model ? `Requested model ${result.model}` : "No model call"} · {result.latencyMs} ms</p></article> : <div className="glass p-8 text-sm text-[#aaa6bb]">Ask a synthetic question to see the result and any retrieved policy sources. No fixture is substituted for a failed model call.</div>}</section>
    </div>}
    <JourneyNext back="/bring?step=2" next="/journey/claim" nextLabel="Explore a separate claim simulation" />
  </Workspace>;
}
