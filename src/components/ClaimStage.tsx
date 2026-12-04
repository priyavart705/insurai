"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import type { Evidence, Message } from "@/engine/types";
import { inr } from "@/lib/money";

type Payload = {
  incident: string;
  transcript: Message[];
  evidence: Evidence;
};

export function ClaimStage() {
  const params = useParams<{ id: string }>();
  const [payload, setPayload] = useState<Payload | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/claims/${params.id}`)
      .then((response) => response.json())
      .then((data) => {
        if (!ignore) setPayload(data);
      });
    return () => {
      ignore = true;
    };
  }, [params.id]);

  useEffect(() => {
    if (!payload) return;
    const timers = [1, 2, 3, 4].map((next, index) =>
      window.setTimeout(() => setStep(next), 650 * (index + 1)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [payload]);

  if (!payload?.evidence) {
    return (
      <Shell>
        <p className="text-[#9a98a8]">Opening the claim.</p>
      </Shell>
    );
  }

  const evidence = payload.evidence;
  const tone =
    evidence.decision === "pay"
      ? "Pay"
      : evidence.decision === "decline"
        ? "Decline"
        : "Needs a person";

  return (
    <Shell>
      <div className="mb-6 flex items-center justify-between">
        <p className="eyebrow">{payload.incident}</p>
        <button className="text-sm text-[#9a98a8]" onClick={() => setStep(4)}>
          Skip
        </button>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className="glass p-6">
          <div className="space-y-3">
            {payload.transcript.map((message) => {
              const cited = evidence.promise?.messageId === message.id && step >= 1;
              return (
                <p
                  key={message.id}
                  className={`rounded-2xl px-4 py-3 leading-7 ${
                    cited ? "bg-white text-black" : "text-[#d7d5e2]"
                  }`}
                >
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                    {message.from} · {message.actor ?? "untagged"}
                  </span>
                  {message.text}
                </p>
              );
            })}
          </div>
        </section>
        <section className="glass p-7">
          <p className={`font-mono text-xs uppercase tracking-[0.22em] text-[#9a82f4] ${step >= 4 ? "opacity-100" : "opacity-0"}`}>
            {tone}
          </p>
          <p className={`pay-figure mt-3 text-6xl tracking-tight md:text-7xl ${step >= 4 ? "opacity-100" : "opacity-0"}`}>
            {evidence.decision === "review" ? "—" : inr(evidence.coveredInr)}
          </p>
          {evidence.decision === "pay" && step >= 4 ? (
            <p className="mt-3 text-sm text-[#9a98a8]">
              Loss {inr(evidence.lossInr)}. Brand keeps {inr(evidence.brandKeepsInr)}.
            </p>
          ) : null}
          <p className={`mt-6 text-xl leading-8 ${step >= 4 ? "reveal" : "opacity-0"}`}>
            {evidence.reason}
          </p>
          <div className="mt-8 space-y-3">
            {evidence.promise && step >= 1 ? (
              <Row label="Promise" quote={evidence.promise.quote} />
            ) : null}
            {evidence.rule && step >= 2 ? (
              <Row label="Frozen rule" quote={evidence.rule.quote} />
            ) : null}
            {evidence.order && step >= 3 ? (
              <Row
                label="Order"
                quote={`${evidence.order.sku} · ${evidence.order.id}${
                  evidence.order.minutesAfterPromise != null
                    ? ` · ${evidence.order.minutesAfterPromise} min`
                    : ""
                }`}
              />
            ) : null}
          </div>
          {evidence.fixNotice && step >= 4 ? (
            <p className="reveal mt-8 rounded-2xl border border-[#ffb45e]/40 bg-[#ffb45e]/10 p-4 text-sm leading-6 text-[#ffd8a8]">
              {evidence.fixNotice}
            </p>
          ) : null}
          <Link href="/book" className="pill pill-light mt-8">
            Open the book
          </Link>
        </section>
      </div>
    </Shell>
  );
}

function Row({ label, quote }: { label: string; quote: string }) {
  return (
    <div className="reveal rounded-2xl border border-white/10 px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">{label}</p>
      <p className="mt-1">{quote}</p>
    </div>
  );
}
