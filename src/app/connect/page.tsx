"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import type { BotEvent, OrderEvent, RefundEvent } from "@/db/store";

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default function ConnectPage() {
  const [feed, setFeed] = useState<{
    bot: BotEvent[];
    orders: OrderEvent[];
    refunds: RefundEvent[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetch("/api/events")
      .then((response) => { if (!response.ok) throw new Error("Feed unavailable"); return response.json(); })
      .then((data: { bot: BotEvent[]; orders: OrderEvent[]; refunds: RefundEvent[] }) => {
        if (!Array.isArray(data?.bot) || !Array.isArray(data?.orders) || !Array.isArray(data?.refunds)) throw new Error("Invalid feed");
        if (!ignore) setFeed(data);
      })
      .catch(() => { if (!ignore) setFailed(true); });
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const bot = feed?.bot ?? [];
  const orders = feed?.orders ?? [];
  const refunds = feed?.refunds ?? [];
  const shopper = bot[0]?.customerKey ?? orders[0]?.customerKey;

  return (
    <Shell>
      <p className="eyebrow">The connection. Three notes, live in this demo.</p>
      <h1 className="mt-4 max-w-[16ch] text-5xl tracking-tight md:text-6xl">
        Two events. No screenshot. No SDK.
      </h1>
      <div className="mt-10 grid gap-3 md:grid-cols-3">
        {[
          ["Bot log", "Door one"],
          ["Orders", "Door two"],
          ["Frozen refund rule", "At quote"],
        ].map(([label, badge]) => (
          <p key={label} className="glass flex items-center justify-between px-5 py-4">
            <span>{label}</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
              {badge}
            </span>
          </p>
        ))}
      </div>

      {shopper ? (
        <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-[#9a98a8]">
          Same shopper on every note · {shopper}
        </p>
      ) : null}

      {!feed ? (failed ? <p role="alert" className="mt-6 text-sm text-[#ffb45e]">The notes could not be loaded. <button className="underline" onClick={() => { setFailed(false); setAttempt((value) => value + 1); }}>Try again</button></p> : <p role="status" className="mt-6 text-sm text-[#9a98a8]">Loading notes…</p>) : bot.length === 0 && orders.length === 0 && refunds.length === 0 ? (
        <p className="glass mt-5 p-6 text-sm leading-6 text-[#c8c6d4]">
          Nothing has arrived yet. Open the shop, talk to the bot, and place the
          order. The chat lands as it is shown. The order and the refund land
          when the order is placed. The refund is labeled simulated.
        </p>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="glass overflow-auto p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a82f4]">
              What the bot tool sent
            </p>
            <div className="mt-4 space-y-3">
              {bot.map((event) => (
                <p
                  key={event.messageId}
                  className="font-mono text-xs leading-5 text-[#d7d5e2]"
                >
                  <span className="text-[#9a98a8]">{clock(event.at)}</span>{" "}
                  <span className="text-[#9a82f4]">
                    {event.from === "shopper" ? "shopper" : (event.actor ?? "unknown")}
                  </span>{" "}
                  {event.text}
                </p>
              ))}
            </div>
          </section>
          <section className="glass overflow-auto p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a82f4]">
              What the shop sent
            </p>
            <div className="mt-4 space-y-3">
              {orders.map((event) => (
                <p
                  key={event.orderId}
                  className="font-mono text-xs leading-5 text-[#d7d5e2]"
                >
                  <span className="text-[#9a98a8]">{clock(event.placedAt)}</span>{" "}
                  {event.orderId} · {event.item} · ₹
                  {event.amountInr.toLocaleString("en-IN")}
                </p>
              ))}
              {refunds.map((event) => (
                <p
                  key={`refund-${event.orderId}`}
                  className="font-mono text-xs leading-5 text-[#d7d5e2]"
                >
                  <span className="text-[#9a98a8]">{clock(event.paidAt)}</span>{" "}
                  simulated refund {event.orderId} · ₹{event.amountInr.toLocaleString("en-IN")} · {event.note}
                </p>
              ))}
            </div>
          </section>
        </div>
      )}

      <p className="mt-6 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        The claim reads only these notes, joined on the shopper key. No refund,
        no pay. A live product still needs a bot-platform partnership, underwriting,
        and a regulatory filing. That is not built here.
      </p>
      <div className="show-exit mt-8 flex flex-wrap gap-3"><Link href="/install" className="pill pill-ghost">← Integration concept</Link><Link href="/business" className="pill pill-light">Continue to ACKO value →</Link></div>
    </Shell>
  );
}
