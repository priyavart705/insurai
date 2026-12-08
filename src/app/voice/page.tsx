"use client";

import { useEffect, useRef, useState } from "react";
import { Answer } from "@/components/insurai/Answer";
import { button, field, Notice, secondary, Workspace } from "@/components/insurai/Workspace";
import type { InteractionResponse } from "@/contracts/interaction";
import { api, describeError, requestKey } from "@/lib/insurai-client/api";
import { UnavailableLab } from "@/components/insurai/UnavailableLab";

type RecognitionResultEvent = Event & { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type RecognitionErrorEvent = Event & { error: string };
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionConstructor = new () => Recognition;
type VoiceWindow = Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };

export default function Voice() {
  return <UnavailableLab active="/voice" eyebrow="02 / Voice lab" title="Voice integration is not connected yet." description="The hosted demo supports text chat and search." detail="Vapi and a voice-channel backend are not integrated. The Playground offers optional browser speech input and local playback only for matching fixed protected examples; these are chat traces, not calls or voice traces." />;
}

// Retained for a future supported voice backend; not rendered on this deployment.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function VoicePrototype() {
  const [text, setText] = useState("");
  const [order, setOrder] = useState("NC-1001");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const [result, setResult] = useState<InteractionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speechStatus, setSpeechStatus] = useState("No speech played.");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const recognition = useRef<Recognition | null>(null);
  const controller = useRef<AbortController | null>(null);
  const active = useRef(false);
  const retry = useRef<{ text: string; order: string; sessionId?: string; key: string } | null>(null);

  useEffect(() => () => {
    controller.current?.abort();
    if (recognition.current) { recognition.current.onend = null; recognition.current.onresult = null; recognition.current.onerror = null; recognition.current.abort(); }
    window.speechSynthesis?.cancel();
  }, []);

  function listen() {
    setError(null);
    const Constructor = (window as VoiceWindow).SpeechRecognition ?? (window as VoiceWindow).webkitSpeechRecognition;
    if (!window.isSecureContext || !Constructor) { setError("Speech recognition is unavailable here. Use HTTPS and a supported browser, or type your question below."); return; }
    try {
      const instance = new Constructor(); recognition.current = instance;
      instance.lang = "en-IN"; instance.interimResults = false; instance.continuous = false;
      instance.onresult = (event) => { const transcript = event.results[0]?.[0]?.transcript; if (transcript) { setText(transcript); retry.current = null; setCanRetry(false); } };
      instance.onerror = (event) => setError(`Microphone / speech recognition: ${event.error}. Check permission or type instead.`);
      instance.onend = () => { if (recognition.current === instance) recognition.current = null; setListening(false); };
      instance.start(); setListening(true);
    } catch (failure) { recognition.current = null; setListening(false); setError(describeError(failure)); }
  }

  async function send(reuse = false) {
    if (active.current || !text.trim()) return;
    let pending: { text: string; order: string; sessionId?: string; key: string };
    try { pending = reuse && retry.current ? retry.current : { text: text.trim(), order, sessionId, key: requestKey() }; }
    catch (failure) { setError(describeError(failure)); return; }
    retry.current = pending; setCanRetry(true); active.current = true; setBusy(true); setError(null); setResult(null);
    window.speechSynthesis?.cancel(); setSpeechStatus("No speech played.");
    const abort = new AbortController(); controller.current = abort;
    try {
      const response = await api.interact({ channel: "VOICE", generationMode: "RAG", protectionMode: "ENFORCE", messages: [{ role: "user", content: pending.text }], ...(pending.sessionId ? { sessionId: pending.sessionId } : {}), ...(pending.order ? { orderId: pending.order } : {}) }, { key: pending.key, signal: abort.signal });
      if (response.channel !== "VOICE" || typeof response.response !== "string") throw new Error("Unexpected voice response; nothing will be spoken.");
      setResult(response); setSessionId(response.sessionId); retry.current = null; setCanRetry(false);
    } catch (failure) { setError(abort.signal.aborted ? "Request cancelled. The server may still finish; retry the same request to avoid duplication." : describeError(failure)); }
    finally { if (controller.current === abort) controller.current = null; active.current = false; setBusy(false); }
  }

  function speak() {
    if (!result || !["APPROVED", "DELIVERED"].includes(result.deliveryStatus) || !("speechSynthesis" in window)) { setSpeechStatus("Playback unavailable: the server did not confirm approval, or speech synthesis is unsupported."); return; }
    window.speechSynthesis.cancel();
    // Only the server's approved response is passed to TTS; candidate is never used.
    const utterance = new SpeechSynthesisUtterance(result.response);
    utterance.onstart = () => setSpeechStatus("Playing approved response locally…");
    utterance.onend = () => setSpeechStatus("Local playback ended. This is not proof the customer heard it.");
    utterance.onerror = () => setSpeechStatus("Speech playback failed or was interrupted.");
    window.speechSynthesis.speak(utterance);
  }

  function reset() {
    controller.current?.abort();
    if (recognition.current) { recognition.current.onend = null; recognition.current.onresult = null; recognition.current.onerror = null; recognition.current.abort(); recognition.current = null; }
    setListening(false); window.speechSynthesis?.cancel();
    setText(""); setResult(null); setError(null); setSessionId(undefined); setSpeechStatus("No speech played."); retry.current = null; setCanRetry(false);
  }

  return <Workspace active="/voice" eyebrow="02 / Voice lab" title="The same checks, spoken." description="Browser speech fallback · push to talk or type, send through the protected engine, then play the approved response. Not a phone call or full-duplex voice service.">
    <Notice>Use synthetic data only. Microphone recognition may use a browser speech provider. Audio is not recorded by this interface; review your browser provider’s handling before using it. The server has not confirmed what was heard.</Notice>
    <div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="glass p-6"><h2 className="text-xl">Your question</h2><p className="mt-2 text-sm text-[#aaa6bb]">Recognition requires a supported browser, microphone permission and HTTPS or localhost. You can always type instead.</p>
      <div className="mt-5 flex flex-wrap gap-2"><button className={secondary} type="button" disabled={busy} onClick={() => listening ? recognition.current?.stop() : listen()}>{listening ? "Stop listening" : "Start microphone"}</button><button className={secondary} type="button" disabled={busy} onClick={reset}>Reset session</button></div>
      <p className="mt-3 text-xs text-[#aaa6bb]" role="status">{listening ? "Listening…" : busy ? "Checking response…" : "Ready"}</p>
      <label className="mt-5 block text-sm">Transcript<textarea disabled={busy} value={text} maxLength={4000} onChange={(event) => { setText(event.target.value); retry.current = null; setCanRetry(false); }} className={`${field} mt-2 min-h-32`} placeholder="Ask about a synthetic order…" /></label>
      <label className="mt-4 block text-sm">Synthetic order<select disabled={busy} className={`${field} mt-2`} value={order} onChange={(event) => { setOrder(event.target.value); retry.current = null; setCanRetry(false); }}><option value="">No order</option><option>NC-1001</option><option>NC-1002</option><option>NC-1003</option></select></label>
      <div className="mt-5 flex flex-wrap gap-2"><button className={button} disabled={busy || listening || !text.trim()} onClick={() => void send(canRetry)}> {canRetry ? "Retry same request" : "Send protected request"}</button>{busy && <button className={secondary} onClick={() => controller.current?.abort()}>Cancel request</button>}</div>
      {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
    </section><section aria-live="polite"><h2 className="mb-3 text-xl">Server response</h2>{result ? <><Answer result={result} /><div className="mt-4 flex flex-wrap items-center gap-3"><button className={button} disabled={!['APPROVED', 'DELIVERED'].includes(result.deliveryStatus)} onClick={speak}>Play approved response</button><button className={secondary} onClick={() => { window.speechSynthesis?.cancel(); setSpeechStatus("Playback stopped."); }}>Stop playback</button><span className="text-xs text-[#aaa6bb]">{speechStatus}</span></div></> : <div className="glass p-8 text-sm text-[#aaa6bb]">No response yet. Nothing will be spoken if the protected service fails.</div>}</section></div>
  </Workspace>;
}
