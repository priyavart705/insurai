import { connection } from "next/server";
import { listEvents } from "@/db/store";

// What the two doors have received so far.
export async function GET() {
  await connection();
  return Response.json(listEvents());
}
