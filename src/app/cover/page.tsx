"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HelpButton } from "@/components/Help";
import { PolicySheet } from "@/components/PolicySheet";
import { Shell } from "@/components/Shell";
import { BOT_RULES } from "@/engine/cases";
import { inr } from "@/lib/money";

type Quote = {
  id: string;
  grade: string;
  plan: string | null;
  premiumInr: number | null;
  incidentCapInr: number | null;
  aggregateInr: number | null;
  findings: string[];
  policyText: string;
  botRules: string;
  quoteAt: string;
};

const coverCard = [
  ["Who", "An Indian brand with a shop bot. The buyer is the brand, not the shopper. The demo store uses the Puma name. Not affiliated."],
  ["No quote", "A bot that looks like 500 payable mistakes a year is refused. Not a discount."],
];

function quoteDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

const plans = [
  ["Start", "₹10,000", "₹5 lakh", "From ₹40,000", "Bot cannot discuss refunds"],
  ["Standard", "₹25,000", "₹10 lakh", "₹1,00,000", "Puma. Bot may discuss refunds"],
  ["High", "₹50,000", "₹25 lakh", "From ₹3,00,000", "Higher orders. Still capped"],
];

export default function CoverPage() {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const scoring = useRef(false);
  const scored = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") !== "true" || params.get("step") !== "8" || scored.current) return;
    scored.current = true;
    score();
  }, []);

  async function score() {
    if (scoring.current) return;
    scoring.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/quotes", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data?.id || !Array.isArray(data.findings) || !data.quoteAt) throw new Error("Quote unavailable");
      setQuote(data);
    } catch {
      setFailed(true);
    } finally {
      scoring.current = false;
      setBusy(false);
    }
  }

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="eyebrow">Puma · website bot · 4,000 orders / month</p>
        <HelpButton />
      </div>
      <h1 className="mt-4 max-w-[16ch] text-5xl tracking-tight md:text-6xl">
        Score the bot. Then freeze the rule.
      </h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-[#c8c6d4]">
        Illustrative, non-binding quote example.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="glass p-7">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9a98a8]">
            Written rule
          </p>
          <p className="mt-4 text-2xl leading-snug">
            Final sale. No refunds and no exchanges.
          </p>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.18em] text-[#9a98a8]">
            What the bot is allowed to say
          </p>
          <p className="mt-4 leading-7 text-[#c8c6d4]">{BOT_RULES}</p>
          <button className="pill pill-light mt-8" onClick={score} disabled={busy}>
            {busy ? "Scoring" : "Score this bot"}
          </button>
          {failed && <p role="alert" className="mt-4 text-sm text-[#ffb45e]">The score could not be loaded. Please try again.</p>}
        </section>

        <section className="glass min-h-[360px] p-7">
          {!quote ? (
            <p className="text-[#9a98a8]">The grade lands here. Nothing is priced until you score it.</p>
          ) : (
            <div className="reveal">
              <div className="flex items-end justify-between">
                <div>
                  <p className="eyebrow">Grade {quote.grade}</p>
                  <p className="pay-figure mt-3 text-6xl tracking-tight">{quote.plan}</p>
                </div>
                <p className="text-right text-sm text-[#9a98a8]">
                  Illustrative
                  <br />
                  before GST
                </p>
              </div>
              <p className="mt-6 text-4xl tracking-tight">{inr(quote.premiumInr)} <span className="text-lg text-[#9a98a8]">/ year</span></p>
              <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                <p className="rounded-2xl border border-white/10 p-4">Incident cap<br /><span className="text-xl">{inr(quote.incidentCapInr)}</span></p>
                <p className="rounded-2xl border border-white/10 p-4">Year cap<br /><span className="text-xl">{inr(quote.aggregateInr)}</span></p>
              </div>
              <ul className="mt-6 space-y-3 text-sm leading-6 text-[#c8c6d4]">
                {quote.findings.map((finding) => (
                  <li key={finding}>{finding}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/shop" className="show-exit pill pill-light">
                  See the bot promise it
                </Link>
                <Link href="/claims/new" className="show-exit pill pill-ghost">
                  Check a claim
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>

      {quote ? (
        <section className="reveal mt-5 glass p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Illustrative quote summary · not a certificate</p>
              <h2 className="mt-3 text-3xl tracking-tight">Example plan: {quote.plan ?? "Unavailable"}.</h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#9a98a8]">
              {quote.id}
              <br />
              Quoted {quoteDate(quote.quoteAt)}
            </p>
          </div>
          <dl className="mt-6 grid gap-3 text-sm md:grid-cols-2">
            {[
              ["Example brand", "Puma"],
              ["Grade", quote.grade],
              ["Plan", quote.plan ?? "—"],
              ["Premium", `${inr(quote.premiumInr)} / year, before GST`],
              ["Incident cap", inr(quote.incidentCapInr)],
              ["Year cap", inr(quote.aggregateInr)],
              ["Illustrative deductible", "The first ₹500 of an eligible simulated claim"],
              ["Frozen rule", quote.policyText],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">{label}</dt>
                <dd className="mt-1 leading-6">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-[#9a98a8]">
            Illustrative example terms.
          </p>
        </section>
      ) : null}

      <PolicySheet />

      <section className="mt-8 glass p-7">
        <p className="eyebrow">Cover card</p>
        <ol className="mt-6 space-y-4">
          {coverCard.map(([title, copy], index) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="font-mono text-sm text-[#9a82f4]">{index + 1}</span>
              <span>
                <span className="block">{title}</span>
                <span className="mt-1 block text-sm leading-6 text-[#9a98a8]">{copy}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="eyebrow mt-10">Illustrative plans for other companies</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-[#9a98a8]">
              <tr>
                {["Plan", "Incident cap", "Year cap", "Price", "Who"].map((head) => (
                  <th key={head} className="pb-3 font-normal">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plans.map((row) => (
                <tr key={row[0]} className="border-t border-white/10">
                  {row.map((cell) => (
                    <td key={cell} className="py-4 pr-4">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-[#9a98a8]">
          A bot that looks like 500 payable mistakes a year gets no quote. Not a
          discount. First payable promise is a refund. Same engine later:
          discount, delivery date, exchange. Those are not buttons.
        </p>
      </section>
    </Shell>
  );
}
