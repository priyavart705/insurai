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

  useEffect(() => {
    fetch("/api/book")
      .then((response) => response.json())
      .then(setBook);
  }, []);

  return (
    <Shell>
      <p className="eyebrow">This week&apos;s book</p>
      <h1 className="mt-4 max-w-[14ch] text-5xl tracking-tight md:text-6xl">
        Puma is one name on the book.
      </h1>
      <div className="mt-8 flex flex-wrap gap-2">
        {(book
          ? [...new Set(book.rows.map((row) => row.merchantName))]
          : ["Puma", "Kiln Home", "Paperboat Studio"]
        ).map((name) => (
          <span
            key={name}
            className="rounded-full border border-white/10 px-4 py-2 text-sm"
          >
            {name}
          </span>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        Synthetic examples, including seeded Kiln Home and Paperboat Studio entries. No insurance is issued and no money is paid; this is not a live business count.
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
        Total simulated recommended amount: {book ? inr(book.paidInr) : "—"}. Not a payment.
      </p>
      <div className="glass mt-6 overflow-hidden">
        <table className="w-full text-left text-sm">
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
      </div>
    </Shell>
  );
}
