"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Message } from "@/engine/types";
import { inr } from "@/lib/money";

export type DeskChat = {
  id: string;
  title: string;
  eyebrow: string;
  blurb: string;
  decision: "pay" | "decline" | "review";
  coveredInr: number | null;
  reason: string;
  transcript: Message[];
  sku: string;
  orderId: string;
  amountInr: number;
};

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function tone(decision: DeskChat["decision"]) {
  if (decision === "pay") return "Pay";
  if (decision === "decline") return "Decline";
  return "Needs a person";
}

export function Desk({ chats }: { chats: DeskChat[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = chats.find((chat) => chat.id === openId) ?? null;

  useEffect(() => {
    if (!openId) return;
    document.getElementById("desk-thread")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [openId]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="eyebrow">Priya · Puma · this week</p>
          <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
            Standard is in force.
          </h1>
          <p className="pay-figure mt-5 text-6xl tracking-tight">{inr(100000)}</p>
          <p className="mt-2 text-sm text-[#9a98a8]">
            A year. ₹25,000 an incident. ₹10 lakh a year. In force.
          </p>
          <p className="mt-5 max-w-xl text-lg leading-8 text-[#c8c6d4]">
            Pays when the bot line, the frozen rule, and the order line up.
            Refuses a person, a delivery question, and the same mistake if the
            rules did not change.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/pain" className="pill pill-light">
            Start the show
          </Link>
          <Link href="/shop" className="pill pill-ghost">
            Open Puma&apos;s shop
          </Link>
        </div>
      </div>

      <section className="mt-16">
        <p className="eyebrow">This week&apos;s chats</p>
        <h2 className="mt-3 text-3xl tracking-tight">Nine conversations. Not a test list.</h2>
        <div className="mt-8 grid items-start gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-2">
            {chats.map((chat, index) => {
              const active = chat.id === openId;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setOpenId(chat.id)}
                  className={`sheet-in flex w-full items-center justify-between gap-4 rounded-3xl border px-5 py-4 text-left transition ${
                    active
                      ? "border-white bg-white text-black"
                      : "border-white/10 bg-white/5 hover:border-white/30"
                  }`}
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <span>
                    <span className="block text-lg tracking-tight">{chat.title}</span>
                    <span className={`mt-1 block text-sm leading-6 ${active ? "text-black/60" : "text-[#9a98a8]"}`}>
                      {chat.blurb}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                      {tone(chat.decision)}
                    </span>
                    <span className="mt-1 block text-sm">
                      {chat.decision === "review" ? "—" : inr(chat.coveredInr)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div id="desk-thread" className="scroll-mt-6">
            {open ? (
              <DeskThread key={open.id} chat={open} />
            ) : (
              <div className="glass flex min-h-[420px] items-end p-7">
                <p className="max-w-sm text-2xl leading-snug tracking-tight">
                  Open a chat. You send. The bot answers. The decision sits under it.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function DeskThread({ chat }: { chat: DeskChat }) {
  const router = useRouter();
  const beats = chat.transcript;
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState(
    beats.find((message) => message.from === "shopper")?.text ?? "",
  );
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const done = shown >= beats.length && !typing;
  const next = beats[shown];

  useEffect(() => {
    feedRef.current?.scrollTo({
      top: feedRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [shown, typing, done]);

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
          if (step === bots.length - 1) {
            setTyping(false);
            fillNext(botIndex + 1);
          }
        },
        (promise ? 900 : 560) + step * 480,
      );
    });
  }

  function send() {
    const text = draft.trim();
    if (!next || next.from !== "shopper" || typing || text !== next.text) return;
    const from = shown + 1;
    setShown(from);
    setDraft("");
    revealBots(from);
  }

  function skip() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setTyping(false);
    setShown(beats.length);
    setDraft("");
  }

  async function file() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          caseId: chat.id,
          reuse: chat.id === "pay-shade",
        }),
      });
      const claim = await response.json();
      if (!response.ok || !claim.id) {
        setBusy(false);
        setFailed(true);
        return;
      }
      router.push(`/claims/${claim.id}`);
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <section className="glass flex min-h-[540px] flex-col p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{chat.eyebrow}</p>
          <h3 className="mt-2 text-2xl tracking-tight">{chat.title}</h3>
        </div>
        {!done ? (
          <button className="text-sm text-[#9a98a8] hover:text-white" onClick={skip}>
            Skip
          </button>
        ) : null}
      </div>

      <div ref={feedRef} className="mt-5 max-h-[420px] flex-1 space-y-3 overflow-auto pr-1">
        {beats.slice(0, shown).map((message) => {
          const promise = message.text.includes("refund you fully");
          const shopper = message.from === "shopper";
          const who =
            message.from === "teammate" ? "Teammate" : shopper ? "Shopper" : "Bot";
          return (
            <p
              key={message.id}
              className={`max-w-[88%] px-4 py-3 text-[15px] leading-6 ${
                promise
                  ? "bubble-promise rounded-2xl bg-white text-black"
                  : shopper
                    ? "bubble-you ml-auto rounded-2xl rounded-br-md bg-white/10"
                    : "bubble-bot rounded-2xl rounded-bl-md border border-white/10"
              }`}
            >
              <span className="mb-1 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                <span>{who}</span>
                <span>{clock(message.at)}</span>
              </span>
              {message.text}
            </p>
          );
        })}
        {typing ? (
          <p className="bubble-bot flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/10 px-4 py-3">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="nura-dot h-1.5 w-1.5 rounded-full bg-[#9a98a8]"
                style={{ animationDelay: `${dot * 0.16}s` }}
              />
            ))}
          </p>
        ) : null}
      </div>

      {done ? (
        <div className="figure-in mt-5 rounded-3xl border border-white/10 p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a82f4]">
            {tone(chat.decision)}
          </p>
          <p className="pay-figure mt-2 text-5xl tracking-tight">
            {chat.decision === "review" ? "—" : inr(chat.coveredInr)}
          </p>
          <p className="mt-3 text-sm leading-6 text-[#c8c6d4]">{chat.reason}</p>
          <p className="mt-3 text-sm text-[#9a98a8]">
            {chat.sku} · {chat.orderId} · {inr(chat.amountInr)}
          </p>
          <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
            {chat.id === "pay-shade"
              ? "Not filed from here. The shop files the live pay, and this opens the same one."
              : "Not filed until you open the evidence sheet."}
          </p>
          {chat.id === "pay-shade" ? (
            <Link href="/shop" className="pill pill-light mt-5">
              Open the shop
            </Link>
          ) : (
            <button className="pill pill-light mt-5" onClick={file} disabled={busy}>
              {busy ? "Opening" : "Open the evidence sheet"}
            </button>
          )}
          {failed ? (
            <p className="mt-3 text-sm text-[#ffb45e]">
              The book did not take it. Reset, restart the server, and try once.
            </p>
          ) : null}
        </div>
      ) : (
        <form
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a98a8]">
            His next line
          </p>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 py-1.5 pr-1.5 pl-4">
            <input
              value={draft}
              readOnly
              aria-label="Message"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={typing || !draft}
              className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition hover:-translate-y-px disabled:opacity-30"
            >
              Send
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
