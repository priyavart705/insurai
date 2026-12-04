"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { CASES } from "@/engine/cases";

export default function NewClaimPage() {
  const router = useRouter();
  const [caseId, setCaseId] = useState(CASES[0].id);
  const [busy, setBusy] = useState(false);
  const selected = CASES.find((item) => item.id === caseId) ?? CASES[0];

  async function check() {
    setBusy(true);
    const response = await fetch("/api/claims", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ caseId }),
    });
    const claim = await response.json();
    router.push(`/claims/${claim.id}`);
  }

  return (
    <Shell>
      <p className="eyebrow">Priya sends the chat and the order</p>
      <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
        Five cases. One click.
      </h1>
      <div className="mt-10 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          {CASES.map((item) => (
            <button
              key={item.id}
              onClick={() => setCaseId(item.id)}
              className={`block w-full rounded-[24px] border px-5 py-4 text-left transition ${
                item.id === caseId
                  ? "border-white bg-white text-black"
                  : "border-white/10 bg-white/5 text-white"
              }`}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-60">
                {item.eyebrow}
              </span>
              <span className="mt-1 block text-xl tracking-tight">{item.title}</span>
            </button>
          ))}
        </div>
        <section className="glass p-7">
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
        </section>
      </div>
    </Shell>
  );
}
