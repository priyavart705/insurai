"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { inr } from "@/lib/money";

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
      <h1 className="mt-4 text-5xl tracking-tight md:text-6xl">More than one company.</h1>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["Paid", book ? String(book.paidCount) : "—"],
          ["Declined", book ? String(book.declinedCount) : "—"],
          ["With a reviewer", book ? String(book.reviewCount) : "—"],
        ].map(([label, value]) => (
          <article key={label} className="glass p-6">
            <p className="text-sm text-[#9a98a8]">{label}</p>
            <p className="pay-figure mt-2 text-5xl">{value}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm text-[#9a98a8]">
        ACKO has paid {book ? inr(book.paidInr) : "—"} on this illustrative book.
      </p>
      <div className="glass mt-6 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="text-[#9a98a8]">
            <tr>
              {["Company", "Incident", "Decision", "ACKO pays"].map((head) => (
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
                <td className="px-5 py-4 capitalize">{row.decision}</td>
                <td className="px-5 py-4">{inr(row.coveredInr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
