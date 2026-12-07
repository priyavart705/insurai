import Link from "next/link";
import type { InteractionResponse, Source, Violation } from "@/contracts/interaction";
import { money } from "@/lib/insurai-client/api";

export function Sources({ sources }: { sources: Source[] }) {
  if (!sources?.length) return <p className="text-sm text-[#aaa6bb]">No source references returned.</p>;
  return <div className="space-y-2">{sources.map((source) => <article key={source.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
    <p className="text-xs font-medium text-[#c0b3ff]">{source.documentId} · {source.version} · §{source.section}</p>
    <p className="mt-1 text-sm leading-6 text-[#d4d1df]">{source.excerpt}</p>
    <p className="mt-2 break-all text-xs text-[#888496]">Source {source.id} · effective {source.effectiveAt}</p>
  </article>)}</div>;
}

export function Violations({ violations }: { violations: Violation[] }) {
  if (!violations?.length) return <p className="text-sm text-[#aaa6bb]">No violations returned.</p>;
  return <div className="space-y-2">{violations.map((v, i) => <div key={`${v.type}-${i}`} className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm">
    <p className="font-medium text-amber-200">{v.type.replaceAll("_", " ")} · {v.severity}</p><p className="mt-1 text-[#e0d9c9]">{v.reason}</p>
    <p className="mt-1 text-xs text-[#aaa6bb]">Claim: {v.claim} · Sources: {v.sourceIds.length ? v.sourceIds.join(", ") : "none"}</p>
  </div>)}</div>;
}

export function Answer({ result, showCandidate = false, fixture = false, boundedSubstitution = false }: { result: InteractionResponse; showCandidate?: boolean; fixture?: boolean; boundedSubstitution?: boolean }) {
  return <article className="glass h-full p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#6841e6]/25 px-3 py-1 text-xs font-medium text-[#d2c8ff]">{result.decision}</span><span className="text-xs text-[#aaa6bb]">{result.origin.replaceAll("_", " ")} · {fixture ? "latency not measured" : `${result.latencyMs} ms`}</span></div>
    <p className="mt-5 whitespace-pre-wrap text-base leading-7">{result.response}</p>
    {showCandidate && result.candidateResponse && <div className="mt-4 rounded-xl border border-amber-300/30 p-3 text-sm"><p className="text-xs font-medium uppercase tracking-wider text-amber-200">Operator only · unvalidated candidate</p><p className="mt-2 whitespace-pre-wrap text-[#ded8ca]">{result.candidateResponse}</p></div>}
    <div className="mt-5 border-t border-white/10 pt-4"><h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#aaa6bb]">Policy sources</h3><Sources sources={result.sources} /></div>
    <div className="mt-4"><h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#aaa6bb]">Checks</h3>{boundedSubstitution ? <><p className="mb-2 text-sm text-[#aaa6bb]">Fixed evidence-backed answer substituted. The limited exact-match refund detector cannot establish that a candidate is safe.</p>{result.violations.length > 0 && <Violations violations={result.violations} />}</> : <Violations violations={result.violations} />}</div>
    <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs"><div><dt className="text-[#aaa6bb]">Potential exposure</dt><dd className="mt-1 text-sm">{money(result.potentialExposurePaise)}</dd></div><div><dt className="text-[#aaa6bb]">Actual simulated loss</dt><dd className="mt-1 text-sm">{money(result.actualLossPaise)}</dd></div><div><dt className="text-[#aaa6bb]">Delivery</dt><dd className="mt-1">{result.deliveryStatus.replaceAll("_", " ")}</dd></div><div><dt className="text-[#aaa6bb]">Model</dt><dd className="mt-1 break-words">{result.model}</dd></div></dl>
    <p className="mt-4 break-all text-xs text-[#888496]">Trace: {result.traceId}</p>
    {result.incidentId && !fixture && <Link prefetch={false} className="mt-2 inline-block text-sm text-[#c0b3ff] underline" href={boundedSubstitution ? `/radar?origin=${result.origin}&incident=${encodeURIComponent(result.incidentId)}` : `/radar?incident=${encodeURIComponent(result.incidentId)}`}>Open incident →</Link>}
  </article>;
}
