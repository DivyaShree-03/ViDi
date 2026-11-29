export type SttProviderName = "sarvam" | "wispr";

export type TranscribeOutcome =
  | "success"
  | "missing_key"
  | "empty_audio"
  | "provider_error";

export interface TranscribeInput {
  audioBytes: Uint8Array;
  mimeType: string;
  fileName?: string;
  languageCode: string;
  requestId: string;
}

export interface TranscribeResult {
  outcome: TranscribeOutcome;
  transcript: string | null;
  provider: SttProviderName;
  model: string | null;
  elapsedMs: number;
  languageCode?: string;
  providerRequestId?: string;
  errorMessage?: string;
  httpStatus?: number;
}

export interface TranscribeProvider {
  readonly name: SttProviderName;
  transcribe(input: TranscribeInput): Promise<TranscribeResult>;
}

function extensionFromMime(mimeType: string): string {
  const base = mimeType.split(";")[0].trim().toLowerCase();
  if (base === "audio/wav" || base === "audio/wave" || base === "audio/x-wav") return "wav";
  if (base === "audio/mpeg" || base === "audio/mp3") return "mp3";
  if (base === "audio/mp4" || base === "audio/m4a" || base === "audio/aac") return "mp4";
  if (base === "audio/ogg") return "ogg";
  if (base === "audio/opus") return "opus";
  if (base === "audio/flac") return "flac";
  return "webm";
}

function cleanMimeType(mimeType: string): string {
  const base = mimeType.split(";")[0].trim().toLowerCase();
  return base || "audio/webm";
}

class SarvamTranscribeProvider implements TranscribeProvider {
  readonly name: SttProviderName = "sarvam";

  async transcribe(input: TranscribeInput): Promise<TranscribeResult> {
    const startedAt = Date.now();
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    const model = process.env.SARVAM_STT_MODEL?.trim() || "saaras:v4";
    const mode = process.env.SARVAM_STT_MODE?.trim() || "transcribe";

    if (!apiKey) {
      return {
        outcome: "missing_key",
        transcript: null,
        provider: this.name,
        model,
        elapsedMs: Date.now() - startedAt,
        errorMessage: "key not set",
      };
    }

    if (!input.audioBytes || input.audioBytes.byteLength === 0) {
      return {
        outcome: "empty_audio",
        transcript: null,
        provider: this.name,
        model,
        elapsedMs: Date.now() - startedAt,
        errorMessage: "No audio captured. Please record again.",
      };
    }

    const ext = extensionFromMime(input.mimeType);
    const cleanMime = cleanMimeType(input.mimeType);
    const filename = input.fileName || `recording.${ext}`;

    const formData = new FormData();
    const audioCopy = new Uint8Array(input.audioBytes.byteLength);
    audioCopy.set(input.audioBytes);
    const blob = new Blob([audioCopy.buffer], { type: cleanMime });
    formData.append("file", blob, filename);
    formData.append("model", model);
    formData.append("mode", mode);
    formData.append("language_code", input.languageCode || "ta-IN");

    try {
      const response = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: {
          "api-subscription-key": apiKey,
        },
        body: formData,
        signal: AbortSignal.timeout(30_000),
      });

      const elapsedMs = Date.now() - startedAt;
      const rawText = await response.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        // Non-JSON error body
      }

      if (!response.ok) {
        const detail =
          (typeof data.message === "string" && data.message) ||
          (typeof data.error === "string" && data.error) ||
          (data.error && typeof (data.error as { message?: unknown }).message === "string"
            ? (data.error as { message: string }).message
            : null) ||
          rawText.slice(0, 200) ||
          `Sarvam API error (${response.status})`;
        return {
          outcome: "provider_error",
          transcript: null,
          provider: this.name,
          model,
          elapsedMs,
          httpStatus: response.status,
          errorMessage: detail,
        };
      }

      const transcript = typeof data.transcript === "string" ? data.transcript.trim() : "";
      if (!transcript) {
        return {
          outcome: "empty_audio",
          transcript: null,
          provider: this.name,
          model,
          elapsedMs,
          providerRequestId: typeof data.request_id === "string" ? data.request_id : undefined,
          errorMessage: "No speech detected in the recording. Please try again.",
        };
      }

      return {
        outcome: "success",
        transcript,
        provider: this.name,
        model,
        elapsedMs,
        languageCode: typeof data.language_code === "string" ? data.language_code : input.languageCode,
        providerRequestId: typeof data.request_id === "string" ? data.request_id : undefined,
      };
    } catch (err) {
      return {
        outcome: "provider_error",
        transcript: null,
        provider: this.name,
        model,
        elapsedMs: Date.now() - startedAt,
        errorMessage: err instanceof Error ? err.message : "Failed to reach Sarvam speech service.",
      };
    }
  }
}

class WisprTranscribeProvider implements TranscribeProvider {
  readonly name: SttProviderName = "wispr";

  async transcribe(input: TranscribeInput): Promise<TranscribeResult> {
    const startedAt = Date.now();
    const apiKey = process.env.WISPR_API_KEY?.trim();
    if (!apiKey) {
      return {
        outcome: "missing_key",
        transcript: null,
        provider: this.name,
        model: "wispr-flow",
        elapsedMs: Date.now() - startedAt,
        errorMessage: "key not set",
      };
    }
    // Placeholder adapter ready for future Wispr Flow integration without changing callers.
    void input;
    return {
      outcome: "provider_error",
      transcript: null,
      provider: this.name,
      model: "wispr-flow",
      elapsedMs: Date.now() - startedAt,
      errorMessage: "Wispr provider adapter is not yet enabled; switch STT_PROVIDER=sarvam.",
    };
  }
}

export function getTranscribeProvider(): TranscribeProvider {
  const configured = (process.env.STT_PROVIDER || "sarvam").trim().toLowerCase();
  if (configured === "wispr") {
    return new WisprTranscribeProvider();
  }
  return new SarvamTranscribeProvider();
}

export async function transcribeAudio(input: TranscribeInput): Promise<TranscribeResult> {
  const provider = getTranscribeProvider();
  return provider.transcribe(input);
}
