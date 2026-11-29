import test from "node:test";
import assert from "node:assert/strict";
import { transcribeAudio } from "./transcribe";

test("returns missing_key ('key not set') when SARVAM_API_KEY is unset", async () => {
  const prevKey = process.env.SARVAM_API_KEY;
  delete process.env.SARVAM_API_KEY;

  try {
    const res = await transcribeAudio({
      audioBytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      languageCode: "ta-IN",
      requestId: "req-1",
    });

    assert.equal(res.outcome, "missing_key");
    assert.equal(res.transcript, null);
    assert.equal(res.errorMessage, "key not set");
    assert.equal(res.provider, "sarvam");
  } finally {
    if (prevKey !== undefined) process.env.SARVAM_API_KEY = prevKey;
  }
});

test("returns provider_error and never an empty successful transcript when Sarvam fails", async () => {
  const prevKey = process.env.SARVAM_API_KEY;
  const prevFetch = globalThis.fetch;
  process.env.SARVAM_API_KEY = "test-key";
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });

  try {
    const res = await transcribeAudio({
      audioBytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      languageCode: "ta-IN",
      requestId: "req-2",
    });

    assert.equal(res.outcome, "provider_error");
    assert.equal(res.transcript, null);
    assert.equal(res.httpStatus, 401);
    assert.equal(res.errorMessage, "Unauthorized");
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = prevKey;
  }
});

test("returns transcript on Sarvam 200 OK", async () => {
  const prevKey = process.env.SARVAM_API_KEY;
  const prevFetch = globalThis.fetch;
  process.env.SARVAM_API_KEY = "test-key";
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        request_id: "sarvam-req-123",
        transcript: "இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது",
        language_code: "ta-IN",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );

  try {
    const res = await transcribeAudio({
      audioBytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      languageCode: "ta-IN",
      requestId: "req-3",
    });

    assert.equal(res.outcome, "success");
    assert.equal(res.transcript, "இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது");
    assert.equal(res.provider, "sarvam");
    assert.equal(res.providerRequestId, "sarvam-req-123");
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = prevKey;
  }
});
