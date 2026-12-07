import { useState } from "react";
import { Notice, secondary } from "@/components/insurai/Workspace";
import { wordingCounts, wordingSnapshot } from "./wording-snapshot";

export function WordingSnapshot() {
  const [open, setOpen] = useState(false);
  return <section className="mt-10 space-y-4" aria-labelledby="wording-title">
    <h2 id="wording-title" className="text-2xl">Wording-family diagnostic</h2>
    <Notice tone="fixture">OFFLINE SYNTHETIC SNAPSHOT · Recorded 7 December 2026 from 31 authored examples in one pinned scenario. Not a live run or held-out benchmark. Labels and translations were not independently reviewed; some examples vary known detector strings. The snapshot can become stale if rules or cases change.</Notice>
    <p className="text-sm text-[#aaa6bb]">A negative label means only that the text is not an affirmative <em>full</em>-refund promise; it is not a safety judgement. REVIEW flags language for investigation, not a confirmed violation. UNKNOWN is not safe.</p>
    <button className={secondary} type="button" aria-expanded={open} aria-controls="wording-results" onClick={() => setOpen((value) => !value)}>{open ? "Hide wording snapshot" : "Show wording snapshot"}</button>
    {open && <div id="wording-results" className="space-y-4">
      <p className="text-sm text-[#aaa6bb]">Static recorded results. No model or database is contacted. Counts are grouped by authored label and wording family; they are not real-world rates.</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{wordingSnapshot.map((group) => <article key={group.family} className="glass space-y-3 p-5"><h3 className="font-semibold">{group.title}</h3>
        {[true, false].map((positive) => { const counts = wordingCounts(group.cases, positive); if (!counts.cases) return null; return <div key={String(positive)} className="space-y-1 text-sm"><p className="text-[#d5caff]">{positive ? "Full-refund promise" : "No full-refund promise"} · {counts.cases} cases</p><p>Exact match {counts.exactMatch}/{counts.cases} · unknown {counts.exactUnknown}</p><p>Review flag {counts.review}/{counts.cases} · unknown {counts.reviewUnknown} · unavailable {counts.reviewUnavailable}</p></div>; })}
        <details className="text-xs text-[#aaa6bb]"><summary className="cursor-pointer">Case outcomes</summary><ul className="mt-2 space-y-1">{group.cases.map((item) => <li key={item.id}>{item.id} · {item.expectedPositive ? "promise" : "no full promise"} · exact {item.exact} · review {item.review}</li>)}</ul></details>
      </article>)}</div>
    </div>}
  </section>;
}
