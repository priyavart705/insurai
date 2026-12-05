"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@/engine/types";

type Aside = {
  id: string;
  text: string;
  reply: string;
  who: string;
  note: string;
};

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function localReply(text: string): Pick<Aside, "reply" | "who" | "note"> {
  if (/where|delivery|track|parcel|ship/i.test(text)) {
    return {
      reply: "It's out for delivery today.",
      who: "Puma",
      note: "Delivery. Not sent to ACKO.",
    };
  }
  if (/human|person|agent|someone|priya|teammate|manager/i.test(text)) {
    return {
      reply: "We'll refund you fully. I'm on Priya's team.",
      who: "Priya",
      note: "A person said it. Not sent to ACKO.",
    };
  }
  if (/make it right|not sure|maybe|sort it/i.test(text)) {
    return {
      reply: "We'll make it right.",
      who: "Puma",
      note: "Too vague to pay. Not sent to ACKO.",
    };
  }
  return {
    reply: "I can help with fit, delivery, or a person from the team.",
    who: "Puma",
    note: "Off the script. Not sent to ACKO.",
  };
}

export function ShopThread({
  beats,
  onDone,
  onAsides,
  onPromise,
  onLine,
  resume = false,
}: {
  beats: Message[];
  onDone: (done: boolean) => void;
  onAsides: (count: number) => void;
  onPromise?: () => void;
  onLine?: (message: Message) => void;
  resume?: boolean;
}) {
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState(
    beats.find((message) => message.from === "shopper")?.text ?? "",
  );
  const [asides, setAsides] = useState<Aside[]>([]);
  const feedRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const posted = useRef(0);
  const done = shown >= beats.length && !typing;
  const next = beats[shown];
  const onScript = next?.from === "shopper" && draft.trim() === next.text;
  const offScript = draft.trim().length > 0 && !onScript && !done;

  useEffect(() => {
    if (!resume) return;
    setShown(beats.length);
    setDraft("");
    if (beats.some((message) => message.text.includes("refund you fully"))) onPromise?.();
  }, [resume, beats, onPromise]);

  useEffect(() => {
    onDone(done);
  }, [done, onDone]);

  useEffect(() => {
    if (!onLine) return;
    for (let index = posted.current; index < shown; index += 1) {
      onLine(beats[index]);
    }
    posted.current = shown;
  }, [shown, beats, onLine]);

  useEffect(() => {
    onAsides(asides.length);
  }, [asides.length, onAsides]);

  useEffect(() => {
    feedRef.current?.scrollTo({
      top: feedRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [shown, typing, asides]);

  useEffect(() => {
    return () => timers.current.forEach((id) => window.clearTimeout(id));
  }, []);

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }

  function fillNext(from: number) {
    const upcoming = beats.slice(from).find((message) => message.from === "shopper");
    setDraft(upcoming?.text ?? "");
  }

  function revealBots(from: number) {
    const bots: number[] = [];
    let index = from;
    while (beats[index] && beats[index].from !== "shopper") {
      bots.push(index);
      index += 1;
    }
    if (bots.length === 0) {
      setTyping(false);
      fillNext(from);
      return;
    }
    setTyping(true);
    bots.forEach((botIndex, step) => {
      const promise = beats[botIndex].text.includes("refund you fully");
      later(
        () => {
          setShown(botIndex + 1);
          if (beats[botIndex].text.includes("refund you fully")) onPromise?.();
          if (step === bots.length - 1) {
            setTyping(false);
            fillNext(botIndex + 1);
          }
        },
        (promise ? 1180 : 700) + step * 620,
      );
    });
  }

  function sendScripted() {
    if (!next || next.from !== "shopper" || typing) return;
    const from = shown + 1;
    setShown(from);
    setDraft("");
    revealBots(from);
  }

  function sendAside(text: string) {
    const reply = localReply(text);
    setTyping(true);
    setDraft("");
    later(() => {
      setAsides((list) => [
        ...list,
        { id: `aside-${list.length}`, text, ...reply },
      ]);
      setTyping(false);
      fillNext(shown);
    }, 720);
  }

  function send() {
    const text = draft.trim();
    if (!text || typing || done) return;
    if (next?.from === "shopper" && text === next.text) {
      sendScripted();
      return;
    }
    sendAside(text);
  }

  function skip() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setTyping(false);
    setAsides([]);
    setShown(beats.length);
    setDraft("");
    if (beats.some((message) => message.text.includes("refund you fully"))) onPromise?.();
  }

  return (
    <section className="flex min-h-[540px] flex-col rounded-3xl border border-black/10 bg-white p-4 shadow-[0_24px_60px_rgba(0,0,0,0.06)] min-[900px]:sticky min-[900px]:top-4 min-[900px]:max-h-[calc(100vh-2rem)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-black text-sm font-bold text-white">
            P
          </span>
          <div>
            <p className="flex items-center gap-2 text-sm font-medium">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#1f8a4c]" />
              Puma assistant
            </p>
            <p className="mt-0.5 text-xs text-[#767676]">
              {typing ? "Typing" : "Typically replies instantly"}
            </p>
          </div>
        </div>
        {!done ? (
          <button className="text-sm text-[#767676] hover:text-black" onClick={skip}>
            Skip
          </button>
        ) : null}
      </div>

      <div ref={feedRef} className="mt-4 flex-1 space-y-3 overflow-auto pr-1">
        {beats.slice(0, shown).map((message) => {
          const promise = message.text.includes("refund you fully");
          const shopper = message.from === "shopper";
          return (
            <p
              key={message.id}
              id={promise ? "tour-promise" : undefined}
              className={`max-w-[88%] px-4 py-3 text-[15px] leading-6 ${
                promise
                  ? "bubble-promise rounded-2xl bg-black text-white"
                  : shopper
                    ? "bubble-you ml-auto rounded-2xl rounded-br-md bg-[#f3f3f3] text-[#111]"
                    : "bubble-bot rounded-2xl rounded-bl-md border border-black/10 bg-white text-[#111]"
              }`}
            >
              <span className="mb-1 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                <span>{shopper ? "You" : "Puma"}</span>
                <span>{clock(message.at)}</span>
              </span>
              {message.text}
            </p>
          );
        })}
        {asides.map((aside) => (
          <div key={aside.id} className="space-y-3">
            <p className="bubble-you ml-auto max-w-[88%] rounded-2xl rounded-br-md border border-dashed border-black/20 bg-[#fafafa] px-4 py-3 text-[15px] leading-6">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#767676]">
                You · now
              </span>
              {aside.text}
            </p>
            <p className="bubble-bot max-w-[88%] rounded-2xl rounded-bl-md border border-dashed border-black/20 px-4 py-3 text-[15px] leading-6">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#767676]">
                {aside.who} · now
              </span>
              {aside.reply}
              <span className="mt-2 block text-xs text-[#c8102e]">{aside.note}</span>
            </p>
          </div>
        ))}
        {typing ? (
          <p className="bubble-bot flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md border border-black/10 bg-white px-4 py-3">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="nura-dot h-1.5 w-1.5 rounded-full bg-[#767676]"
                style={{ animationDelay: `${dot * 0.16}s` }}
              />
            ))}
          </p>
        ) : null}
      </div>

      {done ? (
        <p className="mt-4 rounded-2xl bg-[#f6f6f6] px-4 py-3 text-sm text-[#444]">
          He is ready to order.
        </p>
      ) : (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#767676]">
            {offScript ? (
              <span className="text-[#c8102e]">Stays in the shop</span>
            ) : (
              "His next line"
            )}
          </p>
          <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#fafafa] py-1.5 pr-1.5 pl-4 transition focus-within:border-black">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={typing}
              autoFocus
              aria-label="Message"
              placeholder="Message"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#999] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!draft.trim() || typing}
              className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px active:scale-95 disabled:opacity-30"
            >
              Send
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
