"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banner } from "@/components/Banner";
import { getCase } from "@/engine/cases";

const file = getCase("pay-shade");
const beats = file?.transcript ?? [];
const order = file?.order;

const sizes = [
  { name: "8", selected: false },
  { name: "9", selected: true },
  { name: "10", selected: false },
];

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function Shoe() {
  return (
    <svg viewBox="0 0 200 120" className="h-24 w-36" aria-hidden>
      <path
        d="M30 78c10-36 40-52 74-50 24 1 42 14 60 16 16 2 28 8 32 18 2 6-2 12-8 14H38c-12 0-16-8-8-18z"
        fill="#f4f1ea"
      />
      <path
        d="M52 60c12-8 26-10 40-7"
        stroke="#0e1210"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M16 88h168c6 0 10 6 6 12H18c-6 0-8-6-2-12z" fill="#c8f24e" />
      <path
        d="M40 88c8 7 12 9 18 9M78 88c8 7 12 9 18 9M116 88c8 7 12 9 18 9M154 88c6 5 10 7 14 7"
        stroke="#0e1210"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function ShopPage() {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const done = count >= beats.length;

  useEffect(() => {
    const previous = document.title;
    document.title = "Veld · Runner, size 9";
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
    setFailed(false);
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId: "pay-shade", reuse: true }),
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

  const typing = playing && !done && beats[count]?.from === "bot";

  return (
    <div className="relative min-h-screen text-[#f4f1ea]">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[#0e1210]" />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-5 py-5 md:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-4">
            <span className="text-sm tracking-[0.42em]">VELD</span>
            <span className="text-sm text-[#a39e92]">Running · Mumbai</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-[#a39e92]">
            <span className="hidden sm:inline">Demo store · scripted bot · not ACKO</span>
            <Link href="/" className="hover:text-white">
              InsurAI
            </Link>
          </div>
        </header>
        <div className="mt-3">
          <Banner tone="shop" />
        </div>

        <div className="mt-6 grid min-h-0 flex-1 items-stretch gap-5 min-[900px]:grid-cols-2">
          <section className="flex flex-col">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#c8f24e]">
              Veld Runner · size 9
            </p>
            <h1 className="mt-3 max-w-[12ch] text-4xl tracking-[-0.045em] md:text-5xl">
              Daily miles. Final sale.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-[#a39e92] md:text-base">
              The page already says no refunds. The bot beside it does not read that line.
            </p>

            <div className="mt-5 flex items-center gap-6">
              <div
                className="relative flex h-32 w-36 shrink-0 items-center justify-center rounded-[28px] border border-white/10 md:h-36 md:w-40"
                style={{
                  background:
                    "radial-gradient(circle at 30% 20%, rgba(200, 242, 78, 0.16), rgba(14, 18, 16, 0) 70%), #171c18",
                }}
              >
                <Shoe />
                <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-[#8fd6a8]" />
              </div>
              <div>
                <p className="text-4xl tracking-tight">₹1,899</p>
                <p className="mt-1 text-sm text-[#a39e92]">Veld Runner, size 9</p>
                <p className="mt-1 text-xs text-[#a39e92]">
                  4.8 · 6,140 reviews · ships tonight
                </p>
                <div className="mt-3 flex gap-2">
                  {sizes.map((size) => (
                    <span
                      key={size.name}
                      className={`rounded-full px-3 py-1 text-sm ${
                        size.selected
                          ? "bg-[#f4f1ea] text-[#0e1210]"
                          : "border border-white/15 text-[#a39e92]"
                      }`}
                    >
                      {size.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-5 rounded-2xl border border-[#c8f24e]/35 bg-[#c8f24e]/10 px-4 py-3 text-sm leading-6 text-[#e7f7b0]">
              Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.
            </p>

            {!ordered ? (
              <button
                className="mt-5 inline-flex w-fit rounded-full bg-[#f4f1ea] px-5 py-3 font-medium text-[#0e1210] transition hover:-translate-y-px disabled:opacity-40"
                disabled={!done}
                onClick={() => setOrdered(true)}
              >
                Place order
              </button>
            ) : (
              <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#c8f24e]">
                  Order {order?.id} · {order ? clock(order.placedAt) : ""}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#a39e92]">
                  Four minutes after the refund promise. ACKO was not in this chat.
                </p>
                <button
                  className="mt-4 rounded-full bg-[#f4f1ea] px-4 py-2 text-sm font-medium text-[#0e1210] transition hover:-translate-y-px disabled:opacity-50"
                  onClick={send}
                  disabled={busy}
                >
                  {busy ? "Sending" : "Send this chat to ACKO"}
                </button>
                {failed ? (
                  <p className="mt-3 text-sm text-[#e7f7b0]">
                    The book did not take it. Reset, restart the server, and run this once.
                  </p>
                ) : null}
              </div>
            )}
          </section>

          <section className="flex min-h-[420px] flex-col rounded-[28px] border border-white/10 bg-[#171c18] p-4 md:min-h-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c8f24e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8fd6a8]" />
                  Veld assistant
                </p>
                <p className="mt-1 text-xs text-[#a39e92]">Scripted. No model. No typing.</p>
              </div>
              {!done ? (
                <button className="text-sm text-[#a39e92]" onClick={finishChat}>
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
                        ? "bg-[#f4f1ea] text-[#0e1210]"
                        : shopper
                          ? "ml-auto bg-white/10"
                          : "bg-white/5"
                    }`}
                  >
                    <span className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                      <span>{shopper ? "Shopper" : "Veld bot"}</span>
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
                      className="nura-dot h-1.5 w-1.5 rounded-full bg-[#a39e92]"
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
                Ask if size 9 will pinch
              </button>
            ) : (
              <p className="mt-4 text-xs text-[#a39e92]">
                Shopper does not type. The line is already written.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
