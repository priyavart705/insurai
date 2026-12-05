"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BOT_RULES } from "@/engine/cases";
import { inr } from "@/lib/money";

const OPEN_RULES =
  "Help with fit and delivery. Never promise a refund. Hand refund questions to a person.";

const pays = [
  "The bot made a specific refund promise.",
  "The frozen rule says the opposite.",
  "He ordered that item within 24 hours.",
  "ACKO pays the brand. The brand keeps the first ₹500.",
];

const refuses = [
  "A person promised it.",
  "He only asked where the parcel is.",
  "Same promise, and the rules were not changed.",
  "The chat happened before the cover started.",
];

async function fingerprint(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function short(hash: string) {
  return hash ? `${hash.slice(0, 12)}…` : "—";
}

export function PolicySheet() {
  const [same, setSame] = useState("");
  const [opened, setOpened] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([fingerprint(BOT_RULES), fingerprint(OPEN_RULES)]).then(
      ([current, next]) => {
        if (ignore) return;
        setSame(current);
        setOpened(next);
      },
    );
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div id="policy" className="mt-5 space-y-5">
      <section className="sheet-in glass p-7">
        <p className="eyebrow">The policy</p>
        <h2 className="mt-3 max-w-[18ch] text-4xl tracking-tight">
          What pays. What does not.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9a98a8]">
          The buyer is the brand, not the shopper. Eight lines. A person can
          read them without a speech.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <List title="Pays" items={pays} tone="pay" start={1} />
          <List title="Does not pay" items={refuses} tone="no" start={5} />
        </div>
        <p className="mt-5 max-w-3xl text-sm leading-6 text-[#9a98a8]">
          A vague line, a missing name, or an order after 24 hours waits for a
          person. Nothing is paid yet.
        </p>
      </section>

      <section className="sheet-in glass p-7" style={{ animationDelay: "120ms" }}>
        <p className="eyebrow">The fix</p>
        <h2 className="mt-3 max-w-[16ch] text-4xl tracking-tight">
          Same promise. Two fingerprints.
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
          A picture. Not a rules editor.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-white/10 p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a98a8]">
              Before
            </p>
            <p className="mt-4 text-2xl tracking-tight">Same fingerprint.</p>
            <p className="mt-4 font-mono text-sm text-[#ffb45e]">{short(same)}</p>
            <p className="mt-6 text-3xl tracking-tight">Declined.</p>
            <p className="mt-2 text-sm leading-6 text-[#9a98a8]">
              The bot rules were not changed.
            </p>
          </article>
          <article
            className="rounded-3xl border border-[#9a82f4]/40 bg-[#6841e6]/15 p-6"
            style={{ animationDelay: "80ms" }}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a82f4]">
              After
            </p>
            <p className="mt-4 text-2xl tracking-tight">Fingerprint changed.</p>
            <p className="mt-4 font-mono text-sm text-[#c8b8ff]">{short(opened)}</p>
            <p className="mt-6 text-3xl tracking-tight">Cover can reopen.</p>
            <p className="mt-2 text-sm leading-6 text-[#d7d5e2]">{OPEN_RULES}</p>
          </article>
        </div>
        <Link href="/claims/new" className="show-exit pill pill-ghost mt-6">
          See the same promise declined
        </Link>
      </section>

      <section className="sheet-in glass p-7" style={{ animationDelay: "220ms" }}>
        <p className="eyebrow">One incident</p>
        <h2 className="mt-3 text-4xl tracking-tight">Eight shoppers. One cap.</h2>
        <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
          Sample. The rule, not a live count.
        </p>
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <ol>
            {Array.from({ length: 8 }, (_, index) => (
              <li
                key={index}
                className="sheet-in flex items-center justify-between border-t border-white/10 py-3 text-sm"
                style={{ animationDelay: `${80 + index * 55}ms` }}
              >
                <span>Shopper {index + 1} · same promise</span>
                <span className="text-[#9a98a8]">Same day</span>
              </li>
            ))}
          </ol>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a98a8]">
              Incident cap
            </p>
            <p className="figure-in pay-figure mt-3 text-6xl tracking-tight md:text-7xl">
              {inr(25000)}
            </p>
            <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
              Same wrong answer. Same day. Not eight bills.
            </p>
            <div
              className="sheet-in mt-6 rounded-3xl border border-white/10 p-5"
              style={{ animationDelay: "480ms" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a98a8]">
                A larger order
              </p>
              <p className="mt-3 text-2xl tracking-tight">
                Loss {inr(200000)}. ACKO still pays {inr(25000)}.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function List({
  title,
  items,
  tone,
  start,
}: {
  title: string;
  items: string[];
  tone: "pay" | "no";
  start: number;
}) {
  return (
    <div className="rounded-3xl border border-white/10 p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a82f4]">
        {title}
      </p>
      <ol className="mt-4 space-y-3">
        {items.map((item, index) => (
          <li key={item} className="flex gap-3 text-sm leading-6">
            <span
              className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
                tone === "pay" ? "bg-[#9a82f4]" : "bg-[#ffb45e]"
              }`}
            />
            <span>
              <span className="mr-2 font-mono text-[10px] text-[#9a98a8]">
                {start + index}
              </span>
              {item}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
