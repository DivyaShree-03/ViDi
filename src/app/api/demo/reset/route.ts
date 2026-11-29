import { NextResponse } from "next/server";
import { getDb, resetDemoDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST() {
  const db = getDb();
  const state = resetDemoDatabase(db);
  return NextResponse.json(state);
}
