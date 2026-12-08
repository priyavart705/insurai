import Link from "next/link";
import { Notice, secondary, Workspace } from "./Workspace";

export function UnavailableLab({ active, eyebrow, title, description, detail, showClaims = false }: { active: string; eyebrow: string; title: string; description: string; detail: string; showClaims?: boolean }) {
  return <Workspace active={active} eyebrow={eyebrow} title={title} description={description}>
    <Notice tone="fixture"><strong>NOT AVAILABLE IN THE HOSTED DEMO.</strong> {detail}</Notice>
    <div className="mt-6 flex flex-wrap gap-3"><Link href="/playground" className={secondary}>Open the hosted Playground</Link>{showClaims && <Link href="/claims/new" className={secondary}>View separate synthetic claim examples</Link>}</div>
    {showClaims && <p className="mt-4 text-sm text-[#aaa6bb]">Claim examples are a separate scripted simulation, not claims created from hosted Playground traces. No insurance is issued and no money is paid.</p>}
  </Workspace>;
}
