import Link from "next/link";
import type { ReactNode } from "react";
import { JourneyNav } from "@/components/JourneyNav";

const links = [
  { href: "/playground", label: "Playground" },
  { href: "/voice", label: "Voice lab" },
  { href: "/radar", label: "Radar" },
  { href: "/insurance", label: "Insurance" },
  { href: "/evaluations", label: "Evaluations" },
];

export function Workspace({ active, eyebrow, title, description, children }: { active: string; eyebrow: string; title: string; description: string; children: ReactNode }) {
  return <div className="mx-auto min-h-screen max-w-[1440px] px-5 pb-20 pt-6 md:px-10">
    <header className="mb-10 border-b border-white/10 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-sm font-medium tracking-[.16em]">INSURAI <span className="text-white/40">/ LAB</span></Link>
        <Link href="/pain" className="text-sm text-[#b8b4c9] hover:text-white">← Start the guided journey</Link>
      </div>
      {active === "/playground" && <JourneyNav active="demo" />}
      <details className="mt-5 text-sm text-[#bdb9ca]" open={active !== "/playground" || undefined}>
        <summary className="cursor-pointer">Explore lab pages · other services unavailable</summary>
        <nav aria-label="InsurAI lab" className="mt-4 flex flex-wrap gap-2">
          {links.map((link) => <Link key={link.href} href={link.href} prefetch={false} aria-current={active === link.href ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm transition ${active === link.href ? "bg-white text-black" : "border border-white/10 text-[#c8c6d4] hover:border-white/40"}`}>{link.label}{link.href !== "/playground" && " · unavailable"}</Link>)}
        </nav>
      </details>
    </header>
    <main>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 text-4xl tracking-tight md:text-6xl">{title}</h1>
      <p className="mt-4 max-w-3xl text-base leading-7 text-[#bdb9ca] md:text-lg">{description}</p>
      <div className="mt-9">{children}</div>
    </main>
  </div>;
}

export function Notice({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "error" | "fixture" }) {
  return <div role={tone === "error" ? "alert" : undefined} className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${tone === "error" ? "border-red-400/40 bg-red-400/10 text-red-100" : tone === "fixture" ? "border-amber-400/40 bg-amber-400/10 text-amber-100" : "border-white/10 bg-white/5 text-[#d1cede]"}`}>{children}</div>;
}

export const button = "inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-[#e1dcfb] disabled:cursor-not-allowed disabled:opacity-40";
export const secondary = "inline-flex items-center justify-center rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white transition hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-40";
export const field = "w-full rounded-2xl border border-white/15 bg-[#111019] px-4 py-3 text-sm text-white outline-none placeholder:text-[#777287] focus:border-[#9a82f4]";
