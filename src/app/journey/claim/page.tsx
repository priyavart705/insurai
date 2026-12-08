import Link from "next/link";
import { JourneyNav, JourneyNext } from "@/components/JourneyNav";
import { Shell } from "@/components/Shell";

export default function ClaimJourneyPage() {
  return (
    <Shell>
      <JourneyNav active="claim" />
      <main className="mt-14">
        <p className="journey-kicker">04 / A SEPARATE SYNTHETIC SIMULATION</p>
        <h1 className="journey-headline mt-5">What if a promise<br /><span className="journey-accent">led to a loss?</span></h1>
        <p className="journey-copy mt-6">A scripted shop scenario explores how a claim might be reviewed against a bot message, a policy and an order.</p>
        <div className="journey-demo-guide mt-8 max-w-4xl">
          <p className="text-sm font-medium text-amber-200">Separate from the live Playground</p>
          <p className="mt-2 text-sm leading-6 text-[#d7d5e2]">This scripted example is separate from Playground traces.</p>
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          <div className="journey-card"><p className="journey-card-label">Assumed loss</p><p className="mt-3 text-3xl">₹1,899</p><p className="mt-2 text-sm text-[#bdb9ca]">A synthetic refund in the scenario.</p></div>
          <div className="journey-card"><p className="journey-card-label">Illustrative deductible</p><p className="mt-3 text-3xl">₹500</p><p className="mt-2 text-sm text-[#bdb9ca]">Retained by the simulated shop.</p></div>
          <div className="journey-card"><p className="journey-card-label">Simulated recommendation</p><p className="mt-3 text-3xl text-[#d3c5ff]">₹1,399</p><p className="mt-2 text-sm text-[#bdb9ca]">Illustrative, subject to review.</p></div>
        </div>
        <p className="mt-7 text-sm leading-6 text-[#aaa6bb]">Optional: open the separate scripted cases to inspect the evidence. The result can differ if a prior claim already exists; demo records use temporary storage.</p>
        <Link href="/claims/new" className="pill pill-ghost mt-4">Open simulated claim cases ↗</Link>
      </main>
      <JourneyNext back="/playground" next="/install" nextLabel="See the integration concept" />
    </Shell>
  );
}
