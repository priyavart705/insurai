"use client";

import { useState } from "react";

const steps = [
  ["1", "The brand writes a rule", "Puma’s rule is final sale. No refunds. That text is frozen when ACKO quotes."],
  ["2", "ACKO scores the bot", "Can the bot talk about refunds? If yes, the price is higher. That is the grade."],
  ["3", "A shopper talks to the bot", "On Puma’s site, not inside ACKO. The bot can promise something the rule forbids."],
  ["4", "An order follows", "If the shopper buys after that promise, the brand may have to honor it."],
  ["5", "ACKO checks three lines", "The bot’s words. The frozen rule. The order time. If one is missing, it does not pay."],
  ["6", "The brand must fix the bot", "In this example, a first eligible claim can receive a simulated recommendation. The scripted repeat case is declined."],
];

const words = [
  ["Premium", "The example annual price is ₹1,00,000. It is illustrative; no policy is issued and no premium is collected."],
  ["Loss", "The example assumes a simulated shopper refund of ₹1,899. No real loss or payment is established."],
  ["Deductible", "The example assigns the first ₹500 to the brand, leaving a ₹1,399 simulated recommendation on ₹1,899. No money is paid."],
  ["Incident cap", "An illustrative ₹25,000 limit. Grouping shoppers who received the same answer is a proposed rule, not a live count or a grouped-claims calculation."],
  ["Year cap", "An illustrative ₹10 lakh annual limit, not coverage in force."],
  ["Grade", "How exposed the bot is. Puma is B because the bot is allowed to discuss refunds. A bot that cannot talk about refunds would be cheaper. A bot that fails hundreds of times gets no quote."],
  ["No quote", "In the example, a high-risk bot is refused a quote. This is not a validated profitability or underwriting model."],
];

export function HelpButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="pill pill-ghost text-sm" onClick={() => setOpen(true)}>
        What these words mean
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-4 md:items-center">
          <div className="glass max-h-[86vh] w-full max-w-3xl overflow-auto p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Read this if a judge asks</p>
                <h2 className="mt-3 text-3xl tracking-tight">The path, then the prices.</h2>
                <p className="mt-3 text-sm text-[#d7d5e2]">Synthetic examples only. No insurance is issued and no money is paid.</p>
              </div>
              <button className="text-sm text-[#9a98a8]" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <ol className="mt-8 space-y-4">
              {steps.map(([n, title, copy]) => (
                <li key={n} className="grid grid-cols-[2rem_1fr] gap-3">
                  <span className="font-mono text-sm text-[#9a82f4]">{n}</span>
                  <span>
                    <span className="block">{title}</span>
                    <span className="mt-1 block text-sm leading-6 text-[#9a98a8]">{copy}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
              {words.map(([title, copy]) => (
                <p key={title}>
                  <span className="text-[#9a82f4]">{title}. </span>
                  <span className="text-sm leading-6 text-[#d7d5e2]">{copy}</span>
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
