import Link from "next/link";
import { Shell } from "@/components/Shell";
import { JourneyNav, JourneyNext } from "@/components/JourneyNav";

const doors = [
  {
    n: "Door one",
    title: "The bot tool posts each line.",
    path: "POST /api/events/bot",
    fields: "conversationId, customerKey, sku, message.id, message.at, message.from, message.text, message.actor",
  },
  {
    n: "Door two",
    title: "The shop posts the order.",
    path: "POST /api/events/order",
    fields: "orderId, customerKey, item, amountInr, placedAt",
  },
  {
    n: "Door three",
    title: "The shop posts the refund it actually paid.",
    path: "POST /api/events/refund",
    fields: "orderId, customerKey, amountInr, requestedAt, paidAt, note",
  },
];

const example = `// Concept only: a future authenticated server-side adapter.
// Names and transport below are illustrative, not an available SDK/API.
await insurai.captureSyntheticEvent({
  conversationId: "demo-conversation-01",
  customerKey: "synthetic-shopper-01",
  message: "Example bot promise",
});`;

export default function InstallPage() {
  return (
    <Shell>
      <JourneyNav active="integration" />
      <p className="eyebrow mt-12">05 / Integration concept</p>
      <h1 className="max-w-[14ch] text-5xl tracking-tight md:text-7xl">
        Integrate without replacing the bot.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        A future plugin-style adapter could connect a company’s existing bot and
        order system to an evidence and review workflow. This is a proposed
        integration, not a working SDK or an offer of coverage.
      </p>
      <section aria-label="Conceptual integration diagram" className="glass mt-10 p-6 md:p-8">
        <p className="eyebrow">Concept · not implemented end to end</p>
        <ol className="mt-4 grid gap-3 text-sm leading-6 md:grid-cols-4">
          <li className="rounded-xl border border-white/10 p-4">1 · Existing bot and shop</li>
          <li className="rounded-xl border border-white/10 p-4">2 · Company-side adapter →</li>
          <li className="rounded-xl border border-white/10 p-4">3 · Evidence and policy review →</li>
          <li className="rounded-xl border border-white/10 p-4">4 · Human-reviewed claim simulation</li>
        </ol>
        <p className="mt-5 text-sm text-[#aaa6bb]">Illustrative pseudocode only — not executable, no endpoint or credentials included.</p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-black/30 p-4 text-xs leading-6 text-[#d7d5e2]"><code>{example}</code></pre>
      </section>
      <details className="mt-10">
      <summary className="cursor-pointer text-lg text-[#d7d5e2]">Optional: see the legacy shop demo’s synthetic endpoints</summary>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#aaa6bb]">These legacy demo endpoints handle synthetic notes in temporary SQLite storage. They are not an authenticated partner API and must not receive real customer data. They are separate from Playground traces.</p>
      <ol className="mt-10 space-y-3">
        {doors.map((door) => (
          <li key={door.path} className="glass p-6">
            <p className="eyebrow">{door.n}</p>
            <p className="mt-3 text-2xl tracking-tight">{door.title}</p>
            <p className="mt-3 font-mono text-sm text-[#9a82f4]">{door.path}</p>
            <p className="mt-2 text-sm leading-6 text-[#9a98a8]">{door.fields}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        The demo joins notes by synthetic shopper key. Production would need
        authenticated integrations, consent, data handling, reliable storage,
        underwriting and regulatory review. No Shopify, WhatsApp or other
        partner integration has been established here.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/connect" className="pill pill-light">
          See the notes arrive
        </Link>
        <Link href="/shop" className="pill pill-ghost">
          Make them arrive
        </Link>
      </div>
      </details>
      <JourneyNext back="/journey/claim" next="/business" nextLabel="See the ACKO opportunity" />
    </Shell>
  );
}
