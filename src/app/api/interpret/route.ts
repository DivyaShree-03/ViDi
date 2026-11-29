import { NextResponse } from "next/server";
import { interpretRaviTranscript } from "@/lib/intent/parse";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { transcript?: unknown };
    const transcript = typeof body.transcript === "string" ? body.transcript : "";
    const interpretation = interpretRaviTranscript(transcript);
    return NextResponse.json({
      transcript,
      interpretation,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }
}
