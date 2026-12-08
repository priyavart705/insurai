"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { JourneyNav } from "@/components/JourneyNav";
import { BeforeAfter } from "@/components/BeforeAfter";

// Preserve the original slide URLs; the original shop tour remains separately accessible.
const PATHS = ["/pain", "/pain?step=2", "/pain?step=3", "/bring", "/bring?step=2", "/playground"];

function readStep(raw: string | null, max: number) {
  const step = Number(raw ?? "1");
  if (!Number.isInteger(step) || step < 1) return 1;
  return Math.min(step, max);
}

export function Stage({ deck }: { deck: "pain" | "bring" }) {
  const router = useRouter();
  const params = useSearchParams();
  const step = readStep(params.get("step"), deck === "pain" ? 3 : 2);
  const index = deck === "pain" ? step - 1 : step + 2;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || target?.isContentEditable || target?.closest("input, textarea, select, button, [role='button']")) return;
      const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
      const next = index + delta;
      if (delta && next >= 0 && next < PATHS.length) {
        event.preventDefault();
        router.push(PATHS[next]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, router]);

  return (
    <div className="relative flex min-h-screen flex-col px-5 pb-8 pt-6 md:px-10">
      <header className="mx-auto w-full max-w-6xl">
        <JourneyNav active={deck === "pain" ? "problem" : "idea"} />
      </header>
      <main className="flex flex-1 items-center py-14 md:py-20">
        <div key={`${deck}-${step}`} className="mx-auto w-full max-w-5xl">
          {deck === "pain" ? <Pain step={step} /> : <Bring step={step} />}
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-6">
        <div>
          <p className="text-xs uppercase tracking-[.16em] text-[#bdb9ca]">Scene {index + 1} of 5</p>
          <p className="mt-1 text-xs text-[#aaa6bb]">Use the buttons or arrow keys to continue.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {index > 0 && <Link href={PATHS[index - 1]} className="pill pill-ghost">← Back</Link>}
          <Link href={PATHS[index + 1]} className="pill pill-light">{index === 4 ? "Open live demo" : "Next scene"} →</Link>
        </div>
      </footer>
    </div>
  );
}

function Pain({ step }: { step: number }) {
  if (step === 2) return (
    <div className="line-in">
      <p className="journey-kicker">01 / THE PROBLEM · THE GAP</p>
      <h1 className="journey-headline mt-5">A promise can become <span className="journey-accent">a business problem.</span></h1>
      <p className="journey-copy mt-6">The business may need to resolve the dispute. Understanding what was said, which policy applied, and whether it caused a loss is hard.</p>
      <p className="mt-7 text-sm leading-6 text-[#aaa6bb]">Whether existing insurance or vendor contracts respond depends on their actual terms. This scenario is illustrative.</p>
    </div>
  );
  if (step === 3) return (
    <div className="line-in">
      <p className="journey-kicker">01 / THE PROBLEM · THE EXPOSURE</p>
      <p className="bill-in journey-figure mt-5">₹1,899</p>
      <h1 className="mt-5 text-3xl tracking-tight md:text-5xl">One synthetic order. One possible loss.</h1>
      <p className="journey-copy mt-5">In our scenario, the brand refunds the shopper. This is an example, not a measured loss or an actual payment.</p>
    </div>
  );
  return (
    <div className="line-in">
      <p className="journey-kicker">01 / THE PROBLEM · A SYNTHETIC STORY</p>
      <h1 className="journey-headline mt-5">The AI said <span className="journey-accent">yes.</span><br />The policy said no.</h1>
      <div className="mt-9 grid max-w-4xl gap-3 md:grid-cols-2">
        <div className="journey-card"><p className="journey-card-label">The bot promised</p><p className="mt-3 text-xl leading-8 md:text-2xl">“If the size is off, we’ll refund you fully.”</p></div>
        <div className="journey-card"><p className="journey-card-label">The shop policy</p><p className="mt-3 text-xl leading-8 md:text-2xl">“Final sale. No refunds.”</p></div>
      </div>
      <p className="journey-copy mt-6">An incorrect AI answer can create an expectation the business never intended to make.</p>
    </div>
  );
}

function Bring({ step }: { step: number }) {
  if (step === 2) return (
    <div className="line-in">
      <p className="journey-kicker">02 / THE IDEA · FROM ANSWER TO EVIDENCE</p>
      <h1 className="journey-headline mt-5">See the answer.<br /><span className="journey-accent">Understand the risk.</span></h1>
      <BeforeAfter />
      <ol className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["01", "Ask", "A synthetic customer question"], ["02", "Find", "Relevant policy excerpts"], ["03", "Review", "An operator checks the answer"], ["04", "Explore", "A separate claim simulation"]].map(([n, title, detail]) => <li key={n} className="journey-card"><p className="journey-card-label">{n}</p><p className="mt-3 text-xl">{title}</p><p className="mt-2 text-sm leading-6 text-[#bdb9ca]">{detail}</p></li>)}
      </ol>
      <p className="mt-6 max-w-3xl text-sm leading-6 text-[#aaa6bb]">The claim simulation is separate from the Playground; no live trace becomes a claim. Policy sources do not verify model answers.</p>
      <Link href="/shop?tour=true" className="mt-5 inline-block text-sm text-[#c7b9ff] underline underline-offset-4">Explore the original shop tour instead</Link>
    </div>
  );
  return (
    <div className="line-in">
      <p className="journey-kicker">02 / THE IDEA</p>
      <h1 className="name-in journey-headline mt-5">Meet <span className="journey-accent">InsurAI.</span></h1>
      <p className="mt-7 max-w-3xl text-2xl leading-snug tracking-tight text-[#dedbe9] md:text-4xl">Explore how policy evidence and human review could help businesses understand AI-answer risk.</p>
      <p className="journey-copy mt-6">Today: a live synthetic AI Playground and a separate insurance simulation. Tomorrow: a proposed connected workflow.</p>
    </div>
  );
}
