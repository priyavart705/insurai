"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Banner } from "@/components/Banner";
import { inr } from "@/lib/money";

const PATHS = ["/pain", "/pain?step=2", "/pain?step=3", "/bring", "/bring?step=2"];

function readStep(raw: string | null, max: number) {
  const step = Number(raw ?? "1");
  if (!Number.isInteger(step) || step < 1) return 1;
  return Math.min(step, max);
}

export function Stage({ deck }: { deck: "pain" | "bring" }) {
  const router = useRouter();
  const params = useSearchParams();
  const max = deck === "pain" ? 3 : 2;
  const step = readStep(params.get("step"), max);
  const index = deck === "pain" ? step - 1 : step + 2;

  useEffect(() => {
    function go(next: number) {
      if (next < 0) return;
      if (next >= PATHS.length) {
        router.push("/shop?tour=true");
        return;
      }
      router.push(PATHS[next]);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        go(index + 1);
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        go(index - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, router]);

  return (
    <div
      className={`relative flex min-h-screen flex-col ${
        deck === "pain" ? "bg-[#030306]" : ""
      }`}
    >
      <div className="px-6 pt-6 md:px-10">
        <Banner />
      </div>
      <main className="flex flex-1 items-center px-6 md:px-16">
        <div key={`${deck}-${step}`} className="mx-auto w-full max-w-5xl text-center">
          {deck === "pain" ? <Pain step={step} /> : <Bring step={step} />}
        </div>
      </main>
      <footer className="flex items-center justify-between px-6 pb-8 md:px-10">
        <div className="flex gap-2" aria-hidden>
          {PATHS.map((path, tick) => (
            <span
              key={path}
              className={`h-1 rounded-full transition-all duration-500 ${
                tick === index ? "w-8 bg-white" : "w-2 bg-white/20"
              }`}
            />
          ))}
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/35">
          Arrow
        </p>
      </footer>
    </div>
  );
}

function Pain({ step }: { step: number }) {
  if (step === 2) {
    return (
      <div className="space-y-6 md:space-y-8">
        {[
          "Cyber pays for a break-in.",
          "Tech insurance pays for a bug a human shipped.",
          "The vendor's contract stops at the software fee.",
        ].map((line, index) => (
          <p
            key={line}
            className={`line-in text-3xl tracking-tight md:text-5xl ${
              index === 2 ? "text-white" : "text-white/45"
            }`}
            style={{ animationDelay: `${index * 140}ms` }}
          >
            {line}
          </p>
        ))}
      </div>
    );
  }

  if (step === 3) {
    return (
      <p className="bill-in text-[clamp(4.5rem,14vw,9.5rem)] leading-none tracking-[-0.06em]">
        {inr(1899)}
      </p>
    );
  }

  return (
    <div>
      <p className="line-in text-4xl tracking-tight text-white/55 md:text-6xl">
        The bot promised a refund.
      </p>
      <p
        className="line-in mt-4 text-4xl tracking-tight md:mt-6 md:text-6xl"
        style={{ animationDelay: "160ms" }}
      >
        In this example, the brand refunds the shopper.
      </p>
    </div>
  );
}

function Bring({ step }: { step: number }) {
  if (step === 2) {
    return (
      <div>
        <div className="space-y-3 md:space-y-4">
          {["The bot line.", "The frozen rule.", "The order."].map((line, index) => (
            <p
              key={line}
              className="line-in text-3xl tracking-tight text-white/80 md:text-5xl"
              style={{ animationDelay: `${index * 120}ms` }}
            >
              {line}
            </p>
          ))}
        </div>
        <p
          className="bill-in pay-figure mt-10 text-[clamp(4.5rem,12vw,8rem)] leading-none tracking-[-0.06em]"
          style={{ animationDelay: "420ms" }}
        >
          {inr(1399)}
        </p>
        <p className="mt-3 text-sm text-[#c8c6d4]">Simulated recommendation · no payment is made</p>
        <Link
          href="/shop?tour=true"
          className="pill pill-light line-in mt-10"
          style={{ animationDelay: "640ms" }}
        >
          See it
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="name-in text-6xl tracking-tight md:text-8xl">InsurAI</h1>
      <span className="rule-in mx-auto mt-6 block h-px w-16 bg-[#6841e6]" />
      <p
        className="line-in mx-auto mt-6 max-w-xl text-2xl leading-snug tracking-tight text-[#c8c6d4] md:text-4xl"
        style={{ animationDelay: "220ms" }}
      >
        An illustrative insurance idea for a promise the bot was not allowed to make.
      </p>
    </div>
  );
}
