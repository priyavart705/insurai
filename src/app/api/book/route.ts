import { connection } from "next/server";
import { listClaims } from "@/db/store";

export async function GET() {
  await connection();
  const rows = listClaims();
  const paid = rows.filter((row) => row.decision === "pay");
  return Response.json({
    paidCount: paid.length,
    declinedCount: rows.filter((row) => row.decision === "decline").length,
    reviewCount: rows.filter((row) => row.decision === "review").length,
    paidInr: paid.reduce((sum, row) => sum + (row.coveredInr ?? 0), 0),
    rows: rows.map((row) => ({
      id: row.id,
      merchantName: row.merchantName,
      incident: row.incident,
      decision: row.decision,
      coveredInr: row.coveredInr,
      createdAt: row.createdAt,
      seeded: row.seeded,
    })),
  });
}
