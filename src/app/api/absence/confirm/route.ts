import { NextResponse } from "next/server";
import { confirmRaviAbsence, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      operationId?: unknown;
      transcript?: unknown;
      source?: unknown;
      expectedRevision?: unknown;
    };

    const operationId =
      typeof body.operationId === "string" && body.operationId.trim()
        ? body.operationId.trim()
        : null;
    const transcript =
      typeof body.transcript === "string" ? body.transcript.trim() : "";
    const rawSource = typeof body.source === "string" ? body.source : "sample";
    const source =
      rawSource === "sarvam" || rawSource === "wispr" || rawSource === "clarified"
        ? rawSource
        : "sample";
    const expectedRevision =
      typeof body.expectedRevision === "number" ? body.expectedRevision : undefined;

    if (!operationId) {
      return NextResponse.json(
        { ok: false, message: "operationId is required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = confirmRaviAbsence(db, {
      operationId,
      transcript,
      source,
      expectedRevision,
    });

    if (!result.ok) {
      return NextResponse.json(result, { status: 409 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : "Failed to save absence.",
      },
      { status: 500 }
    );
  }
}
