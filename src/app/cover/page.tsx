"use client";

import Link from "next/link";
import { useState } from "react";
import { HelpButton } from "@/components/Help";
import { Shell } from "@/components/Shell";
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
  ["Who", "An Indian brand with a shop bot. The buyer is the brand, not the shopper. Demo brand is Nura."],
  ["Start", "₹10,000 an incident. ₹5 lakh a year. From ₹40,000. The bot cannot discuss refunds."],
  ["Standard", "₹25,000 an incident. ₹10 lakh a year. ₹1,00,000. Nura. The bot may discuss refunds."],
  ["High", "₹50,000 an incident. ₹25 lakh a year. From ₹3,00,000. Higher orders. Still capped."],
  ["Pays", "A bot refund promise that breaks the frozen rule, then a matching order within 24 hours. ACKO pays after the first ₹500."],
  ["Does not pay", "A human promise. A delivery question. The same cause if the bot rules were not changed."],
  ["One incident", "Five hundred shoppers, same wrong answer, same day. One cap. Not five hundred bills."],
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
  ["Standard", "₹25,000", "₹10 lakh", "₹1,00,000", "Nura. Bot may discuss refunds"],
  ["High", "₹50,000", "₹25 lakh", "From ₹3,00,000", "Higher orders. Still capped"],
];

export default function CoverPage() {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);

  async function score() {
    setBusy(true);
    const response = await fetch("/api/quotes", { method: "POST" });
    setQuote(await response.json());
    setBusy(false);
  }

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="eyebrow">Nura · website bot · 4,000 orders / month</p>
        <HelpButton />
      </div>
      <h1 className="mt-4 max-w-[16ch] text-5xl tracking-tight md:text-6xl">
        Score the bot. Then freeze the rule.
      </h1>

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
          <p className="mt-4 leading-7 text-[#c8c6d4]">
            Help with shade and delivery. You may discuss refunds if the shopper
            is unhappy. Offer a human if they ask.
          </p>
          <button className="pill pill-light mt-8" onClick={score} disabled={busy}>
            {busy ? "Scoring" : "Score this bot"}
          </button>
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
                <Link href="/shop" className="pill pill-light">
                  See the bot promise it
                </Link>
                <Link href="/claims/new" className="pill pill-ghost">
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
              <p className="eyebrow">Certificate · synthetic</p>
              <h2 className="mt-3 text-3xl tracking-tight">Nura is on Standard.</h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#9a98a8]">
              {quote.id}
              <br />
              Quoted {quoteDate(quote.quoteAt)}
            </p>
          </div>
          <dl className="mt-6 grid gap-3 text-sm md:grid-cols-2">
            {[
              ["Holder", "Nura"],
              ["Grade", quote.grade],
              ["Plan", quote.plan ?? "—"],
              ["Premium", `${inr(quote.premiumInr)} / year, before GST`],
              ["Incident cap", inr(quote.incidentCapInr)],
              ["Year cap", inr(quote.aggregateInr)],
              ["Brand keeps", "The first ₹500 of a paid claim"],
              ["Frozen rule", quote.policyText],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">{label}</dt>
                <dd className="mt-1 leading-6">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-[#9a98a8]">
            Supporting material. The evidence sheet is the product. This is not an IRDAI-filed policy.
          </p>
        </section>
      ) : null}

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
        <p className="eyebrow mt-10">Plans for other companies</p>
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
