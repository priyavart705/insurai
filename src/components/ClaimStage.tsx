"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { buildRca } from "@/engine/rca";
import type { Evidence, Message } from "@/engine/types";
import { inr } from "@/lib/money";
import { simulatedDecisionLabel, simulatedFix, simulatedRcaMarkdown, simulatedReason } from "@/lib/simulated-claim";
import { openGate } from "@/lib/tour";

type Payload = {
  incident: string;
  transcript: Message[];
  evidence: Evidence;
  rulesHash: string | null;
};

export function ClaimStage() {
  const params = useParams<{ id: string }>();
  return <ClaimContent key={params.id} id={params.id} />;
}

function ClaimContent({ id }: { id: string }) {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [problem, setProblem] = useState<"missing" | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/claims/${encodeURIComponent(id)}`)
      .then(async (response) => {
        if (!response.ok) {
          if (!ignore) setProblem(response.status === 404 ? "missing" : "error");
          return;
        }
        const data = (await response.json()) as Payload;
        if (!ignore) {
          if (!data?.evidence || !Array.isArray(data.transcript)) setProblem("error");
          else { setProblem(null); setPayload(data); }
        }
      })
      .catch(() => {
        if (!ignore) setProblem("error");
      });
    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  useEffect(() => {
    if (!payload) return;
    const timers = [1, 2, 3, 4].map((next, index) =>
      window.setTimeout(() => setStep((current) => Math.max(current, next)), 650 * (index + 1)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [payload]);

  useEffect(() => {
    if (!payload || step < 4) return;
    openGate("reviewed");
    if (payload.evidence.decision === "decline") openGate("declined");
  }, [payload, step]);

  if (problem) {
    return (
      <Shell>
        <p className="eyebrow">Not in this book</p>
        <h1 className="mt-4 max-w-[16ch] text-5xl tracking-tight">
          {problem === "missing" ? "This claim is unavailable." : "Could not load this claim."}
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-[#9a98a8]">
          {problem === "missing" ? "The link may have expired; demo records use temporary storage." : "Check your connection and try opening it again."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">{problem === "error" && <button className="pill pill-light" onClick={() => { setProblem(null); setAttempt((value) => value + 1); }}>Try loading again</button>}<Link href="/claims/new" className="pill pill-ghost">Choose a claim case</Link><Link href="/journey/claim" className="pill pill-ghost">Return to the guided story</Link><Link href="/shop" className="pill pill-ghost">Open the shop</Link></div>
      </Shell>
    );
  }

  if (!payload?.evidence) {
    return (
      <Shell>
        <p className="text-[#9a98a8]">Opening the claim.</p>
      </Shell>
    );
  }

  const evidence = payload.evidence;
  const rca = buildRca(evidence, payload.rulesHash ?? "");
  const tone = simulatedDecisionLabel(evidence.decision);

  return (
    <Shell>
      <div className="show-exit mb-5 flex flex-wrap gap-4 text-sm text-[#c7b9ff]"><Link href="/claims/new" className="underline underline-offset-4">← Choose another case</Link><Link href="/journey/claim" className="underline underline-offset-4">Return to the guided claim story</Link></div>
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
          <p className="mb-4 text-sm leading-6 text-[#d7d5e2]">
            Simulated claim recommendation · subject to review.
          </p>
          <p className={`font-mono text-xs uppercase tracking-[0.22em] text-[#9a82f4] ${step >= 4 ? "opacity-100" : "opacity-0"}`}>
            {tone}
          </p>
          <p id="tour-pay" className={`pay-figure mt-3 text-6xl tracking-tight md:text-7xl ${step >= 4 ? "opacity-100" : "opacity-0"}`}>
            {evidence.decision === "review" ? "—" : inr(evidence.coveredInr)}
          </p>
          {evidence.decision === "pay" && step >= 4 ? (
            <p className="mt-3 text-sm text-[#9a98a8]">
              Simulated loss {inr(evidence.lossInr)}. The scenario assumes a shopper refund; the brand&apos;s share is {inr(evidence.brandKeepsInr)}.
            </p>
          ) : null}
          {evidence.cover && step >= 1 ? (
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a98a8]">
              Scenario quote {day(evidence.cover.quoteAt)}. Chat {day(evidence.cover.chatAt)}. No coverage is in force.
            </p>
          ) : null}
          <p className={`mt-6 text-xl leading-8 ${step >= 4 ? "reveal" : "opacity-0"}`}>
            {simulatedReason(evidence.reason)}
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
            {evidence.refund && step >= 3 ? (
              <Row
                label="Simulated refund · the loss"
                quote={`${inr(evidence.refund.amountInr)} · ${day(evidence.refund.paidAt)} · ${evidence.refund.note} Simulated.`}
              />
            ) : null}
          </div>
          {evidence.decision === "pay" && evidence.promise && evidence.order && step >= 3 ? (
            <Timeline
              promiseAt={evidence.promise.at}
              promiseId={evidence.promise.messageId}
              orderAt={evidence.order.placedAt}
              orderId={evidence.order.id}
              minutes={evidence.order.minutesAfterPromise}
            />
          ) : null}
          {evidence.fixNotice && step >= 4 ? (
            <p id="tour-fix" className="reveal mt-8 rounded-2xl border border-[#ffb45e]/40 bg-[#ffb45e]/10 p-4 text-sm leading-6 text-[#ffd8a8]">
              {evidence.fixNotice}
            </p>
          ) : null}
          {rca && step >= 4 ? (
            <RcaPanel rca={rca} claimId={id} />
          ) : null}
          <Link href="/book" className="show-exit pill pill-light mt-8">
            Open the book
          </Link>
        </section>
      </div>
    </Shell>
  );
}

function day(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function Row({ label, quote }: { label: string; quote: string }) {
  return (
    <div className="reveal rounded-2xl border border-white/10 px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">{label}</p>
      <p className="mt-1">{quote}</p>
    </div>
  );
}

function Timeline({
  promiseAt,
  promiseId,
  orderAt,
  orderId,
  minutes,
}: {
  promiseAt: string;
  promiseId: string;
  orderAt: string;
  orderId: string;
  minutes: number | null;
}) {
  const clock = (iso: string) =>
    new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));

  return (
    <div className="reveal mt-4 rounded-2xl border border-white/10 px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
        Order timing · not proof of reliance or causation
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1">
          <p className="font-mono text-xs text-[#c8c6d4]">{clock(promiseAt)}</p>
          <p className="mt-1 text-sm">Promise {promiseId}</p>
        </div>
        <div className="relative h-px flex-1 bg-white/20">
          <span className="absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full bg-[#9a82f4]" />
          <span className="absolute -top-[3px] right-0 h-[7px] w-[7px] rounded-full bg-[#9a82f4]" />
          {minutes != null ? (
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9a98a8]">
              {minutes} min
            </span>
          ) : null}
        </div>
        <div className="flex-1 text-right">
          <p className="font-mono text-xs text-[#c8c6d4]">{clock(orderAt)}</p>
          <p className="mt-1 text-sm">Order {orderId}</p>
        </div>
      </div>
    </div>
  );
}

function RcaPanel({ rca, claimId }: { rca: ReturnType<typeof buildRca>; claimId: string }) {
  const [copied, setCopied] = useState(false);
  if (!rca) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(simulatedRcaMarkdown(rca!, claimId, "Puma"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="reveal mt-6 rounded-[24px] border border-white/10 p-5">
      <p className="eyebrow">RCA · for the bot team</p>
      <p className="mt-2 text-sm text-[#9a98a8]">Synthetic scenario analysis, not a coverage decision.</p>
      <p className="mt-3 text-lg leading-7">{rca.headline}</p>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
            Bot rules say
          </p>
          <p className="mt-2 text-sm leading-6 text-[#d7d5e2]">
            You may discuss refunds if the shopper is unhappy.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
            Frozen policy says
          </p>
          <p className="mt-2 text-sm leading-6 text-[#d7d5e2]">{rca.broke?.quote}</p>
        </div>
      </div>

      {rca.proof ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#c8c6d4]">
          <span>Promise {rca.said.id}</span>
          <span className="text-[#6841e6]">→</span>
          <span>
            Order {rca.proof.order}
            {rca.proof.minutesAfter != null ? ` · ${rca.proof.minutesAfter} min later` : ""}
          </span>
        </div>
      ) : null}

      <ol className="mt-4 space-y-2 text-sm leading-6 text-[#d7d5e2]">
        {rca.fix.map((step, index) => (
          <li key={step} className="grid grid-cols-[1.4rem_1fr] gap-2">
            <span className="font-mono text-[#9a82f4]">{index + 1}.</span>
            <span>{simulatedFix(step)}</span>
          </li>
        ))}
      </ol>

      <p className="mt-4 font-mono text-[10px] leading-5 uppercase tracking-[0.14em] text-[#9a98a8]">
        Cause {rca.verification.causeKey} · rules hash {rca.verification.rulesHash.slice(0, 12)}… Same cause
        again on an unchanged hash auto-declines in this example. The illustrated rules describe a re-score, not real coverage.
      </p>

      <button
        className="pill pill-ghost mt-5 text-sm"
        onClick={copy}
      >
        {copied ? "Copied. Paste it to the bot team." : "Copy RCA for the bot team"}
      </button>
    </section>
  );
}
