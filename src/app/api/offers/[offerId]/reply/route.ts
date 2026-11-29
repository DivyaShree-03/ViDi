import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { replyToOffer, resolveWorkerId } from "@/lib/coverage";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ offerId: string }> }
) {
  try {
    const { offerId } = await context.params;
    const body = (await request.json()) as {
      workerId?: unknown;
      decision?: unknown;
      operationId?: unknown;
    };

    const rawWorkerId = typeof body.workerId === "string" ? body.workerId : "";
    const workerId = resolveWorkerId(rawWorkerId);
    const decision = body.decision === "accept" || body.decision === "decline" ? body.decision : null;
    const operationId =
      typeof body.operationId === "string" && body.operationId.trim()
        ? body.operationId.trim()
        : null;

    if (!workerId || !decision || !operationId) {
      return NextResponse.json(
        { ok: false, message: "workerId, decision ('accept' | 'decline'), and operationId are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = replyToOffer(db, {
      offerId,
      workerId,
      decision,
      operationId,
    });

    if (!result.ok) {
      const status = result.code === "NOT_FOUND" ? 404 : 409;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : "Failed to process offer reply.",
      },
      { status: 500 }
    );
  }
}
