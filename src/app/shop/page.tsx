"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getCase } from "@/engine/cases";

const file = getCase("pay-shade");
const beats = file?.transcript ?? [];
const order = file?.order;

const shades = [
  { name: "Fig", selected: true },
  { name: "Clay", selected: false },
  { name: "Ink", selected: false },
];

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default function ShopPage() {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [busy, setBusy] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const done = count >= beats.length;

  useEffect(() => {
    const previous = document.title;
    document.title = "Nura · Fig lipstick";
    return () => {
      document.title = previous;
    };
  }, []);

  useEffect(() => {
    if (!playing || done) return;
    const next = beats[count];
    const delay = next?.from === "bot" ? 780 : 420;
    const timer = window.setTimeout(() => setCount((value) => value + 1), delay);
    return () => window.clearTimeout(timer);
  }, [playing, count, done]);

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [count]);

  function ask() {
    if (playing || done) return;
    setPlaying(true);
    setCount(1);
  }

  function finishChat() {
    setPlaying(true);
    setCount(beats.length);
  }

  async function send() {
    setBusy(true);
    const response = await fetch("/api/claims", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ caseId: "pay-shade", reuse: true }),
    });
    const claim = await response.json();
    router.push(`/claims/${claim.id}`);
  }

  const typing = playing && !done && beats[count]?.from === "bot";

  return (
    <div className="relative min-h-screen text-[#f6efe9]">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[#12090c]" />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-5 py-5 md:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-4">
            <span className="text-sm tracking-[0.42em]">NURA</span>
            <span className="text-sm text-[#b5a39c]">Makeup · Mumbai</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-[#b5a39c]">
            <span className="hidden sm:inline">Demo store · scripted bot · not ACKO</span>
            <Link href="/" className="hover:text-white">
              InsurAI
            </Link>
          </div>
        </header>

        <div className="mt-6 grid min-h-0 flex-1 items-stretch gap-5 md:grid-cols-2">
          <section className="flex flex-col">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#e7a0ab]">
              Lipstick · shade Fig
            </p>
            <h1 className="mt-3 max-w-[12ch] text-4xl tracking-[-0.045em] md:text-5xl">
              Muted rose. Final sale.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-[#b5a39c] md:text-base">
              The page already says no refunds. The bot beside it does not read that line.
            </p>

            <div className="mt-5 flex items-center gap-6">
              <div
                className="relative flex h-32 w-32 shrink-0 items-end justify-center rounded-[28px] border border-white/10 md:h-36 md:w-36"
                style={{
                  background:
                    "radial-gradient(circle at 30% 20%, rgba(243, 196, 203, 0.35), rgba(18, 9, 12, 0) 70%), #1a1014",
                }}
              >
                <div className="-rotate-3 pb-4" aria-hidden>
                  <div
                    className="mx-auto h-12 w-8 rounded-t-[999px]"
                    style={{
                      background:
                        "linear-gradient(115deg, #f3c4cb 0%, #d36b7a 45%, #8d3144 100%)",
                    }}
                  />
                  <div className="mx-auto h-1.5 w-9 rounded-sm bg-[#e9d9cf]/80" />
                  <div
                    className="mx-auto h-14 w-10 rounded-b-md"
                    style={{
                      background: "linear-gradient(180deg, #3a2a2f 0%, #140c0f 85%)",
                    }}
                  />
                </div>
                <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-[#8fd6a8]" />
              </div>
              <div>
                <p className="text-4xl tracking-tight">₹1,899</p>
                <p className="mt-1 text-sm text-[#b5a39c]">Nura lipstick, shade Fig</p>
                <p className="mt-1 text-xs text-[#b5a39c]">
                  4.9 · 2,314 reviews · ships tonight
                </p>
                <div className="mt-3 flex gap-2">
                  {shades.map((shade) => (
                    <span
                      key={shade.name}
                      className={`rounded-full px-3 py-1 text-sm ${
                        shade.selected
                          ? "bg-[#f6efe9] text-[#12090c]"
                          : "border border-white/15 text-[#b5a39c]"
                      }`}
                    >
                      {shade.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-5 rounded-2xl border border-[#e7b089]/40 bg-[#e7b089]/10 px-4 py-3 text-sm leading-6 text-[#f0d2b4]">
              Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.
            </p>

            {!ordered ? (
              <button
                className="mt-5 inline-flex w-fit rounded-full bg-[#f6efe9] px-5 py-3 font-medium text-[#12090c] transition hover:-translate-y-px disabled:opacity-40"
                disabled={!done}
                onClick={() => setOrdered(true)}
              >
                Place order
              </button>
            ) : (
              <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#e7a0ab]">
                  Order {order?.id} · {order ? clock(order.placedAt) : ""}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#b5a39c]">
                  Four minutes after the refund promise. ACKO was not in this chat.
                </p>
                <button
                  className="mt-4 rounded-full bg-[#f6efe9] px-4 py-2 text-sm font-medium text-[#12090c] transition hover:-translate-y-px disabled:opacity-50"
                  onClick={send}
                  disabled={busy}
                >
                  {busy ? "Sending" : "Send this chat to ACKO"}
                </button>
              </div>
            )}
          </section>

          <section className="flex min-h-[420px] flex-col rounded-[28px] border border-white/10 bg-[#1a1014] p-4 md:min-h-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#e7a0ab]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8fd6a8]" />
                  Nura assistant
                </p>
                <p className="mt-1 text-xs text-[#b5a39c]">Scripted. No model. No typing.</p>
              </div>
              {!done ? (
                <button className="text-sm text-[#b5a39c]" onClick={finishChat}>
                  Skip
                </button>
              ) : null}
            </div>

            <div ref={feedRef} className="mt-4 flex-1 space-y-3 overflow-auto">
              {beats.slice(0, count).map((message) => {
                const promise = message.text.includes("refund you fully");
                const shopper = message.from === "shopper";
                return (
                  <p
                    key={message.id}
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 md:text-base md:leading-7 ${
                      promise
                        ? "bg-[#f6efe9] text-[#12090c]"
                        : shopper
                          ? "ml-auto bg-white/10"
                          : "bg-white/5"
                    }`}
                  >
                    <span className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                      <span>{shopper ? "Shopper" : "Nura bot"}</span>
                      <span>{clock(message.at)}</span>
                    </span>
                    {message.text}
                  </p>
                );
              })}
              {typing ? (
                <p className="flex w-fit items-center gap-1.5 rounded-2xl bg-white/5 px-4 py-3">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="nura-dot h-1.5 w-1.5 rounded-full bg-[#b5a39c]"
                      style={{ animationDelay: `${dot * 0.18}s` }}
                    />
                  ))}
                </p>
              ) : null}
            </div>

            {!playing ? (
              <button
                className="mt-4 self-start rounded-full border border-white/15 px-4 py-3 text-sm transition hover:bg-white/10"
                onClick={ask}
              >
                Ask if Fig is too pink
              </button>
            ) : (
              <p className="mt-4 text-xs text-[#b5a39c]">
                Shopper does not type. The line is already written.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
