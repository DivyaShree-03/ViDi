import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getReplacementWorkerState } from "@/lib/coverage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workerId: string }> }
) {
  const { workerId } = await context.params;
  const db = getDb();
  const state = getReplacementWorkerState(db, workerId);
  if (!state) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
