"use client";

import { useState } from "react";

const steps = [
  ["1", "The brand writes a rule", "Puma’s rule is final sale. No refunds. That text is frozen when ACKO quotes."],
  ["2", "ACKO scores the bot", "Can the bot talk about refunds? If yes, the price is higher. That is the grade."],
  ["3", "A shopper talks to the bot", "On Puma’s site, not inside ACKO. The bot can promise something the rule forbids."],
  ["4", "An order follows", "If the shopper buys after that promise, the brand may have to honor it."],
  ["5", "ACKO checks three lines", "The bot’s words. The frozen rule. The order time. If one is missing, it does not pay."],
  ["6", "The brand must fix the bot", "The first proven mistake can be paid. The same mistake, with no rule change, is declined."],
];

const words = [
  ["Premium", "What the brand pays ACKO once a year to be covered. Puma’s is ₹1,00,000. This is not a refund."],
  ["Loss", "The order the brand has to make good. On stage that is ₹1,899. A lakh-value order is still a loss, but ACKO does not pay the full lakh."],
  ["Deductible", "The first ₹500 of a paid claim stays with the brand. So a ₹1,899 loss becomes an ACKO pay of ₹1,399. The brand still feels the mistake."],
  ["Incident cap", "The most ACKO pays for one mistake. On Standard, ₹25,000. In the proposed policy, shoppers who got the same wrong answer in one day share that one cap. This screen is the rule, not a live count. The ₹500 deductible is per paid claim in this build."],
  ["Year cap", "The most ACKO pays that brand in the whole year. On Standard, ₹10 lakh. After that, the cover is used up."],
  ["Grade", "How exposed the bot is. Puma is B because the bot is allowed to discuss refunds. A bot that cannot talk about refunds would be cheaper. A bot that fails hundreds of times gets no quote."],
  ["No quote", "We refuse the cheap plan. Refusal is how ACKO stays profitable. The cap alone does not save a bad bot."],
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
