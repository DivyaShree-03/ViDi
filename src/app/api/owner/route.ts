import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getOwnerDashboardState } from "@/lib/coverage";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const state = getOwnerDashboardState(db);
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
