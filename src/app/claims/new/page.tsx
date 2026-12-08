"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Shell } from "@/components/Shell";
import { CASES } from "@/engine/cases";

export default function NewClaimPage() {
  const router = useRouter();
  const [caseId, setCaseId] = useState(CASES[0].id);
  const [checking, setChecking] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const checkingRef = useRef(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const selected = CASES.find((item) => item.id === caseId) ?? CASES[0];
  const busy = checking || navigating;

  useEffect(() => {
    if (caseId === CASES[0].id) return;
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [caseId]);

  async function check() {
    if (checkingRef.current || navigating) return;
    checkingRef.current = true;
    setChecking(true);
    setFailed(false);
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId }),
      });
      const claim = await response.json();
      if (!response.ok || !claim.id) {
        setFailed(true);
        return;
      }
      // Clear the request state before leaving: Next.js preserves this page on back navigation.
      setChecking(false);
      startTransition(() => router.push(`/claims/${claim.id}`));
    } catch {
      setFailed(true);
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }

  return (
    <Shell>
      <Link href="/journey/claim" className="text-sm text-[#c7b9ff] underline underline-offset-4">← Back to the guided claim story</Link>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-[#c8c6d4]">Separate scripted simulation · not linked to Playground traces. Prior claims can change the outcome.</p>
      <p className="eyebrow">Priya sends the chat and the order</p>
      <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
        Nine cases. One click.
      </h1>
      <div className="mt-10 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          {CASES.map((item) => {
            const active = item.id === caseId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                disabled={busy}
                onClick={() => {
                  setCaseId(item.id);
                  setFailed(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-[24px] border px-5 py-4 text-left transition ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-white/10 bg-white/5 text-white"
                }`}
              >
                <span>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] opacity-60">
                    {item.eyebrow}
                  </span>
                  <span className="mt-1 block text-xl tracking-tight">{item.title}</span>
                </span>
                <span
                  className={`font-mono text-lg ${active ? "opacity-100" : "opacity-25"}`}
                  aria-hidden
                >
                  →
                </span>
              </button>
            );
          })}
        </div>
        <div ref={previewRef}>
          <section className="glass scroll-mt-6 p-7">
          <p className="eyebrow">{selected.eyebrow}</p>
          <div className="mt-6 space-y-4">
            {selected.transcript.map((message) => (
              <p key={message.id} className="text-lg leading-7">
                <span className="mr-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
                  {message.from}
                </span>
                {message.text}
              </p>
            ))}
          </div>
          <p className="mt-8 border-t border-white/10 pt-5 text-sm text-[#9a98a8]">
            {selected.order.sku} · {selected.order.id} · ₹{selected.order.amountInr.toLocaleString("en-IN")}
          </p>
          <button className="pill pill-light mt-8" onClick={check} disabled={busy}>
            {busy ? "Checking" : "Check this claim"}
          </button>
          {failed ? (
            <p role="alert" className="mt-4 text-sm text-[#9a98a8]">
              The check could not be completed. A claim may have been created; <Link href="/book" className="underline">check the book</Link> before trying again.
            </p>
          ) : null}
          </section>
        </div>
      </div>
    </Shell>
  );
}
