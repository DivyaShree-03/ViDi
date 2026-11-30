import { NextResponse } from "next/server";
import {
  clearSmokeTrials,
  deleteSmokeTrial,
  getDb,
  listSmokeTrials,
  markSmokeTrialSwitchedToSample,
  recordSmokeTrial,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const trials = listSmokeTrials(getDb());
  return NextResponse.json({ trials }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();

    if (body.action === "mark_sample" && typeof body.trialId === "string") {
      markSmokeTrialSwitchedToSample(db, body.trialId);
      return NextResponse.json({ trials: listSmokeTrials(db) });
    }

    const speakerLabel =
      typeof body.speakerLabel === "string" && body.speakerLabel.trim()
        ? body.speakerLabel.trim()
        : "Speaker 1";
    const setting = body.setting === "noisy" ? "noisy" : "quiet";
    const intended = body.intended === "can_come" ? "can_come" : "cannot_come";
    const detectedPolarity =
      body.detectedPolarity === "cannot_come" ||
      body.detectedPolarity === "can_come" ||
      body.detectedPolarity === "unclear"
        ? body.detectedPolarity
        : "failed";
    const transcript = typeof body.transcript === "string" ? body.transcript : null;
    const provider = typeof body.provider === "string" ? body.provider : "sarvam";
    const model = typeof body.model === "string" ? body.model : null;
    const elapsedMs = typeof body.elapsedMs === "number" ? body.elapsedMs : null;
    const errorMessage = typeof body.errorMessage === "string" ? body.errorMessage : null;

    const trial = recordSmokeTrial(db, {
      speakerLabel,
      setting,
      intended,
      transcript,
      detectedPolarity,
      provider,
      model,
      elapsedMs,
      errorMessage,
    });

    return NextResponse.json({ trial, trials: listSmokeTrials(db) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save trial." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const trialId = searchParams.get("trialId");
  const db = getDb();
  if (trialId) {
    deleteSmokeTrial(db, trialId);
  } else {
    clearSmokeTrials(db);
  }
  return NextResponse.json({ trials: listSmokeTrials(db) });
}
