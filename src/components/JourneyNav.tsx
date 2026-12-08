import Link from "next/link";
import { MotionToggle } from "@/components/MotionToggle";

const steps = [
  { id: "problem", label: "The problem", href: "/pain" },
  { id: "idea", label: "The idea", href: "/bring" },
  { id: "demo", label: "Live demo", href: "/playground" },
  { id: "claim", label: "Claim simulation", href: "/journey/claim" },
  { id: "integration", label: "Integration", href: "/install" },
  { id: "value", label: "ACKO value", href: "/business" },
] as const;

export type JourneyStep = (typeof steps)[number]["id"];

export function JourneyNav({ active }: { active: JourneyStep }) {
  const current = steps.findIndex((step) => step.id === active);
  return (
    <nav aria-label="Guided demo journey" className="journey-nav">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="journey-kicker">INSURAI <span className="text-white/40">/ GUIDED DEMO</span></span>
        <div className="flex flex-wrap items-center gap-4"><MotionToggle /><span className="text-xs text-[#bdb9ca]">{String(current + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")} · {steps[current].label}</span></div>
      </div>
      <ol className="journey-steps">
        {steps.map((step, index) => (
          <li key={step.id}>
            <Link href={step.href} prefetch={false} aria-current={active === step.id ? "step" : undefined} className={`journey-step ${active === step.id ? "journey-step-active" : ""}`}>
              <span className="journey-step-number">{String(index + 1).padStart(2, "0")}</span> {step.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function JourneyNext({ back, next, nextLabel }: { back: string; next: string; nextLabel: string }) {
  return (
    <nav aria-label="Continue the guided demo" className="journey-next">
      <Link href={back} className="pill pill-ghost">← Back</Link>
      <Link href={next} className="pill pill-light">{nextLabel} →</Link>
    </nav>
  );
}
