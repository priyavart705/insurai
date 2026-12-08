"use client";

import { useEffect, useRef, useState } from "react";
import { secondary } from "@/components/insurai/Workspace";

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: Event & { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function BrowserSpeech({ disabled, onTranscript, onListeningChange }: { disabled: boolean; onTranscript: (text: string) => void; onListeningChange: (listening: boolean) => void }) {
  const recognition = useRef<Recognition | null>(null);
  const listeningChange = useRef(onListeningChange);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Ready. You can type instead.");
  useEffect(() => { listeningChange.current = onListeningChange; }, [onListeningChange]);
  useEffect(() => () => {
    const instance = recognition.current;
    recognition.current = null;
    if (instance) {
      instance.onend = null; instance.onresult = null; instance.onerror = null;
      try { instance.abort(); } catch { /* Recognition may already have ended. */ }
      setListening(false);
      setStatus("Microphone stopped. You can type instead.");
      listeningChange.current(false);
    }
  }, []);

  function toggle() {
    if (recognition.current) { recognition.current.stop(); return; }
    const Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!window.isSecureContext || !Constructor) { setStatus("Speech recognition is unavailable in this browser. Type or choose an example instead."); return; }
    try {
      const instance = new Constructor(); recognition.current = instance;
      instance.lang = "en-IN"; instance.interimResults = false; instance.continuous = false;
      instance.onresult = (event) => { const text = event.results[0]?.[0]?.transcript; if (text) { onTranscript(text); setStatus("Transcript received. Check and correct it before submitting."); } };
      instance.onerror = () => setStatus("Speech recognition failed. Check microphone permission or type instead.");
      instance.onend = () => { if (recognition.current === instance) recognition.current = null; setListening(false); onListeningChange(false); };
      instance.start(); setListening(true); onListeningChange(true); setStatus("Listening…");
    } catch { recognition.current = null; setListening(false); onListeningChange(false); setStatus("Microphone could not start. Check permission or type instead."); }
  }
  return <div className="space-y-2"><button className={secondary} type="button" disabled={disabled} onClick={toggle}>{listening ? "Stop microphone" : "Start microphone"}</button><p role="status" className="text-xs text-[#aaa6bb]">{status}</p></div>;
}
