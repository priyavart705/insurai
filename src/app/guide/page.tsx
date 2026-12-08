import Link from "next/link";
import { Shell } from "@/components/Shell";

const chapters = [
  ["01", "The problem", "/pain", "Walk through the example using the scene buttons or arrow keys."],
  ["02", "The idea", "/bring", "Introduce the proposed evidence and review workflow."],
  ["03", "Live demo", "/playground", "Try a live Knowledge answer or a fixed Protected example."],
  ["04", "Claim simulation", "/journey/claim", "Explore the separate claim story and optional cases."],
  ["05", "Integration", "/install", "Show the proposed adapter and optional legacy shop details."],
  ["06", "ACKO value", "/business", "Discuss the illustrative business opportunity."],
] as const;

export default function GuidePage() {
  return <Shell>
    <p className="eyebrow">Presenter guide</p>
    <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">Six chapters. One journey.</h1>
    <p className="mt-5 max-w-2xl text-lg leading-8 text-[#c8c6d4]">Follow the guided path, or jump to a chapter. The original shop tour remains optional.</p>
    <ol className="mt-8 grid gap-3">{chapters.map(([number, title, href, description]) => <li key={href} className="glass p-5"><Link href={href} className="text-xl text-[#d7cfff] underline underline-offset-4">{number} · {title}</Link><p className="mt-2 text-sm leading-6 text-[#c8c6d4]">{description}</p></li>)}</ol>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/pain" className="pill pill-light">Start the guided journey →</Link><Link href="/shop?tour=true" className="pill pill-ghost">Open the original shop tour</Link></div>
  </Shell>;
}
