import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { transcribeAudio } from "@/lib/stt/transcribe";
import { interpretRaviTranscript } from "@/lib/intent/parse";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio");
    const language = (formData.get("language") as string | null) || "ta-IN";
    const requestId =
      (formData.get("requestId") as string | null) || crypto.randomUUID();

    if (!audioFile || !(audioFile instanceof Blob)) {
      return NextResponse.json(
        {
          outcome: "empty_audio",
          transcript: null,
          provider: "sarvam",
          model: null,
          elapsedMs: 0,
          errorMessage: "No audio file was provided.",
          interpretation: null,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const audioBytes = new Uint8Array(arrayBuffer);
    const mimeType = audioFile.type || "audio/webm";
    const fileName = "name" in audioFile && typeof audioFile.name === "string"
      ? audioFile.name
      : undefined;

    const result = await transcribeAudio({
      audioBytes,
      mimeType,
      fileName,
      languageCode: language,
      requestId,
    });

    if (result.outcome === "success" && result.transcript) {
      const interpretation = interpretRaviTranscript(result.transcript);
      return NextResponse.json({
        ...result,
        interpretation,
      });
    }

    const status =
      result.outcome === "missing_key"
        ? 503
        : result.outcome === "empty_audio"
          ? 422
          : 502;

    return NextResponse.json(
      {
        ...result,
        interpretation: null,
      },
      { status }
    );
  } catch (err) {
    return NextResponse.json(
      {
        outcome: "provider_error",
        transcript: null,
        provider: "sarvam",
        model: null,
        elapsedMs: 0,
        errorMessage: err instanceof Error ? err.message : "Failed to process transcription request.",
        interpretation: null,
      },
      { status: 500 }
    );
  }
}
