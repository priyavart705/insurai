import { Shell } from "@/components/Shell";

const steps = [
  ["01", "Shop", "A shopper asks Puma's bot if size 9 will pinch. The bot promises a full refund. The product page says final sale."],
  ["02", "Order", "He places the ₹1,899 order four minutes later. The brand now has a bill it did not mean to create."],
  ["03", "Quote", "ACKO already scored that bot. Grade B. ₹1,00,000 a year. That price is the premium, not the refund."],
  ["04", "Check", "Priya sends the chat and the order. ACKO cites the promise, the frozen rule, and the order."],
  ["05", "Pay", "ACKO pays ₹1,399. Puma keeps the first ₹500. The RCA goes to the bot team: what the bot said, the rule it broke, the fix."],
  ["06", "Again", "The same promise, with the same bot rules, is declined. A new rules hash reopens cover."],
];

export default function GuidePage() {
  return (
    <Shell>
      <p className="eyebrow">Show path</p>
      <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
        Six beats. Do not skip the shop.
      </h1>
      <section className="glass mt-8 p-6">
        <p className="eyebrow">Clicks, in order</p>
        <p className="mt-4 text-lg leading-8 text-[#d7d5e2]">
          /pain, then the arrow, then See it. Send the line already in the box
          until the black refund line. Place order. The corner card stays quiet
          until ₹1,399 lands. Do not invent a line. Do not skip the ₹1,399.
        </p>
      </section>
      <ol className="mt-6 grid gap-4 md:grid-cols-2">
        {steps.map(([n, title, copy]) => (
          <li key={n} className="glass p-6">
            <p className="font-mono text-xs text-[#9a82f4]">{n}</p>
            <p className="mt-3 text-2xl tracking-tight">{title}</p>
            <p className="mt-3 text-sm leading-6 text-[#9a98a8]">{copy}</p>
          </li>
        ))}
      </ol>
    </Shell>
  );
}
