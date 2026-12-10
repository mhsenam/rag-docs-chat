import { connection, NextResponse } from "next/server";
import { getIndexStats, listDocs } from "@/lib/store";

/** The full seeded doc set with its chunks, for the source browser. */
export async function GET() {
  // Opt out of static prerendering: the mode depends on runtime env vars.
  await connection();
  return NextResponse.json({ ...getIndexStats(), docs: listDocs() });
}
