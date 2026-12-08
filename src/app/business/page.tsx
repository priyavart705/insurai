import Link from "next/link";
import { Shell } from "@/components/Shell";
import { JourneyNav } from "@/components/JourneyNav";

const ledger = [
  ["Premium, one year", "₹1,00,000"],
  ["This afternoon", "₹1,399"],
  ["Shop keeps", "₹500"],
  ["Incident cap", "₹25,000"],
  ["Year cap", "₹10,00,000"],
  ["A ₹2,00,000 order", "Still ₹25,000"],
];

export default function BusinessPage() {
  return (
    <Shell>
      <JourneyNav active="value" />
      <p className="eyebrow mt-12">06 / ACKO value</p>
      <h1 className="max-w-[14ch] text-5xl tracking-tight md:text-7xl">
        A possible business model, not a forecast.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        A future offering could combine evidence collection, human review and
        insurance for eligible AI-related losses. The scenario below is
        illustrative and savings have not been validated.
      </p>
      <section className="mt-10 grid gap-3 md:grid-cols-2">
        <article className="journey-card"><p className="journey-card-label">For businesses</p><h2 className="mt-3 text-2xl">Understand the risk</h2><p className="mt-3 text-sm leading-6 text-[#bdb9ca]">Bring relevant policy evidence into review and explore how an AI promise could become a loss.</p></article>
        <article className="journey-card"><p className="journey-card-label">For ACKO · opportunity to explore</p><h2 className="mt-3 text-2xl">A potential new offering</h2><p className="mt-3 text-sm leading-6 text-[#bdb9ca]">Explore an evidence-informed product and pilot, subject to underwriting, regulatory and operational review.</p></article>
      </section>
      <section className="glass mt-6 p-6 md:p-8">
        <p className="eyebrow">Illustrative scenario · not a quote</p>
        <dl className="mt-2">
          {ledger.map(([label, value]) => (
            <div key={label} className="ledger-row">
              <dt className="text-[#9a98a8]">{label}</dt>
              <dd className="text-right text-2xl tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-sm leading-6 text-[#9a98a8]">
          The synthetic scenario assumes a ₹1,899 loss and a ₹500 deductible,
          yielding a ₹1,399 simulated recommendation. Prices are illustrative,
          before GST.
        </p>
      </section>
      <section className="mt-6 grid gap-3 md:grid-cols-2">
        <article className="glass p-6">
          <p className="eyebrow">The control</p>
          <p className="mt-3 text-2xl leading-8 tracking-tight">
            Repeat risk would need review.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
            The scripted example illustrates reviewing recurring causes and
            controls. Real underwriting and eligibility rules are not established.
          </p>
        </article>
        <article className="glass p-6">
          <p className="eyebrow">The pool. A scenario.</p>
          <p className="mt-3 text-2xl leading-8 tracking-tight">
            100 companies at ₹1,00,000 is ₹1 crore of premium.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
            This is arithmetic, not validated demand, revenue or a forecast.
            Profitability would depend on claims, expenses, risk and underwriting.
          </p>
        </article>
      </section>
      <nav aria-label="End of guided demo" className="journey-next">
        <Link href="/install" className="pill pill-ghost">← Integration</Link>
        <Link href="/pain" className="pill pill-light">Replay the journey ↗</Link>
      </nav>
    </Shell>
  );
}
