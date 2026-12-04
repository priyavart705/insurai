import Link from "next/link";
import { Shell } from "@/components/Shell";

export default function Home() {
  return (
    <Shell>
      <section className="grid items-end gap-12 pt-10 lg:grid-cols-[1.3fr_0.7fr] lg:pt-16">
        <div>
          <p className="eyebrow reveal">Why this exists</p>
          <h1 className="display reveal mt-6 max-w-[12ch]">
            A promise the bot was not allowed to make.
          </h1>
          <p className="reveal mt-8 max-w-xl text-lg leading-8 text-[#9a98a8] [animation-delay:120ms]">
            InsurAI is ACKO cover for that loss. The brand is the policyholder.
            ACKO pays only when the bot line, the frozen rule, and the order
            line up.
          </p>
          <div className="reveal mt-10 flex flex-wrap gap-3 [animation-delay:180ms]">
            <Link href="/shop" className="pill pill-light">
              Open Veld&apos;s shop
            </Link>
            <Link href="/guide" className="pill pill-ghost">
              Show path
            </Link>
          </div>
        </div>
        <aside className="glass reveal p-7 [animation-delay:220ms]">
          <p className="eyebrow">2024 BCCRT 149</p>
          <p className="mt-5 text-2xl leading-snug tracking-tight">
            Air Canada&apos;s chatbot promised a bereavement discount. A tribunal
            ordered the airline to pay.
          </p>
          <p className="mt-5 text-sm leading-6 text-[#9a98a8]">
            We start smaller. A shop order. A frozen rule. A rupee amount a
            person can audit in twenty seconds.
          </p>
        </aside>
      </section>

      <section className="mt-20 grid gap-4 md:grid-cols-3">
        {[
          ["₹1,399", "What ACKO pays on the demo loss. The brand keeps the first ₹500."],
          ["One incident", "Five hundred shoppers, same wrong answer, same day. Still one cap."],
          ["Not 500 bills", "A bot that fails that often does not get the ₹1 lakh plan."],
        ].map(([title, copy], index) => (
          <article key={title} className="glass p-6" style={{ animationDelay: `${index * 80}ms` }}>
            <p className="text-3xl tracking-tight">{title}</p>
            <p className="mt-3 text-sm leading-6 text-[#9a98a8]">{copy}</p>
          </article>
        ))}
      </section>
    </Shell>
  );
}
