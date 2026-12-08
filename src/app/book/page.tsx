"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { inr } from "@/lib/money";
import { simulatedDecisionLabel } from "@/lib/simulated-claim";

type Row = {
  id: string;
  merchantName: string;
  incident: string;
  decision: string;
  coveredInr: number | null;
  createdAt: string;
  seeded: boolean;
};

type Book = {
  paidCount: number;
  declinedCount: number;
  reviewCount: number;
  paidInr: number;
  rows: Row[];
};

export default function BookPage() {
  const [book, setBook] = useState<Book | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetch("/api/book")
      .then((response) => {
        if (!response.ok) throw new Error("Book unavailable");
        return response.json();
      })
      .then((data: Book) => {
        if (!Array.isArray(data?.rows)) throw new Error("Invalid book");
        if (!ignore) setBook(data);
      })
      .catch(() => { if (!ignore) setFailed(true); });
    return () => { ignore = true; };
  }, [attempt]);

  return (
    <Shell>
      <p className="eyebrow">This week&apos;s book</p>
      <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
        Puma is one name on the book.
      </h1>
      <div className="mt-8 flex flex-wrap gap-2">
        {(book ? [...new Set(book.rows.map((row) => row.merchantName))] : []).map((name) => (
          <span
            key={name}
            className="rounded-full border border-white/10 px-4 py-2 text-sm"
          >
            {name}
          </span>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        Illustrative examples, including seeded Kiln Home and Paperboat Studio entries; this is not a live business count.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["Simulated pay recommendations", book ? String(book.paidCount) : "—"],
          ["Simulated declines", book ? String(book.declinedCount) : "—"],
          ["Needs review", book ? String(book.reviewCount) : "—"],
        ].map(([label, value]) => (
          <article key={label} className="glass p-6">
            <p className="text-sm text-[#9a98a8]">{label}</p>
            <p className="pay-figure mt-2 text-5xl">{value}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm text-[#9a98a8]">
        Total simulated recommended amount: {book ? inr(book.paidInr) : "—"}.
      </p>
      {!book && (failed ? <p role="alert" className="mt-6 text-sm text-[#ffb45e]">The book could not be loaded. <button className="underline" onClick={() => { setFailed(false); setAttempt((value) => value + 1); }}>Try again</button></p> : <p role="status" className="mt-6 text-sm text-[#9a98a8]">Loading the book…</p>)}
      {book && book.rows.length === 0 && <p className="mt-6 text-sm text-[#9a98a8]">No claim examples are in the book yet.</p>}
      {book && book.rows.length > 0 && <div className="glass mt-6 overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="text-[#9a98a8]">
            <tr>
              {["Company", "Incident", "Simulated decision", "Suggested amount"].map((head) => (
                <th key={head} className="px-5 py-4 font-normal">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {book?.rows.map((row) => (
              <tr key={row.id} className="border-t border-white/10">
                <td className="px-5 py-4">{row.merchantName}</td>
                <td className="px-5 py-4">
                  {row.seeded ? (
                    row.incident
                  ) : (
                    <Link href={`/claims/${row.id}`} className="underline decoration-white/20 underline-offset-4">
                      {row.incident}
                    </Link>
                  )}
                </td>
                <td className="px-5 py-4">{simulatedDecisionLabel(row.decision)}</td>
                <td className="px-5 py-4">{inr(row.coveredInr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/claims/new" className="pill pill-ghost">Choose a claim case</Link><Link href="/journey/claim" className="pill pill-ghost">Return to the guided story</Link></div>
    </Shell>
  );
}
