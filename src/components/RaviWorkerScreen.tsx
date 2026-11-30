"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Mic,
  RefreshCw,
  RotateCcw,
  Square,
  UserCheck,
  X,
} from "lucide-react";
import type { RaviWorkerState, SmokeTrialRecord } from "@/lib/db";
import type { InterpretedUtterance } from "@/lib/intent/parse";
import { SAMPLE_TRANSCRIPT } from "@/lib/intent/parse";
import RoleNav from "./RoleNav";
import SmokeTestPanel, { type SmokeSelection } from "./SmokeTestPanel";

type FlowPhase =
  | "idle"
  | "recording"
  | "transcribing"
  | "error"
  | "review"
  | "saving";

interface TranscriptDraft {
  transcript: string;
  source: "sample" | "sarvam" | "wispr" | "clarified";
  provider?: string;
  model?: string | null;
  elapsedMs?: number;
  interpretation: InterpretedUtterance;
  operationId: string;
  switchedFromError?: boolean;
}

interface TranscriptionErrorState {
  outcome: string;
  message: string;
  provider?: string;
}

function generateOperationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `OP-${crypto.randomUUID()}`;
  }
  return `OP-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export default function RaviWorkerScreen({
  initialState,
}: {
  initialState: RaviWorkerState;
}) {
  const [workerState, setWorkerState] = useState<RaviWorkerState>(initialState);
  const [phase, setPhase] = useState<FlowPhase>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [draft, setDraft] = useState<TranscriptDraft | null>(null);
  const [txError, setTxError] = useState<TranscriptionErrorState | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [smokeOpen, setSmokeOpen] = useState(false);
  const [smokeTrials, setSmokeTrials] = useState<SmokeTrialRecord[]>([]);
  const [smokeSelection, setSmokeSelection] = useState<SmokeSelection>({
    speakerLabel: "Speaker 1",
    setting: "quiet",
    intended: "cannot_come",
  });
  const [lastFailedTrialId, setLastFailedTrialId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRecordingRef = useRef(false);

  const revokeAudioUrl = useCallback((url: string | null) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      revokeAudioUrl(audioUrl);
    };
  }, [audioUrl, revokeAudioUrl]);

  // Sync latest state on mount/tab focus so two tabs stay consistent
  const refreshWorkerState = useCallback(async () => {
    try {
      const res = await fetch("/api/worker/ravi", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as RaviWorkerState;
        setWorkerState(next);
      }
    } catch {
      // keep current state on transient network glitch
    }
  }, []);

  useEffect(() => {
    const onFocus = () => {
      void refreshWorkerState();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshWorkerState]);

  useEffect(() => {
    fetch("/api/smoke-trials", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { trials?: SmokeTrialRecord[] } | null) => {
        if (data?.trials) setSmokeTrials(data.trials);
      })
      .catch(() => {});
  }, []);

  const logSmokeTrial = useCallback(
    async (payload: {
      transcript: string | null;
      detectedPolarity: "cannot_come" | "can_come" | "unclear" | "failed";
      provider: string;
      model?: string | null;
      elapsedMs?: number | null;
      errorMessage?: string | null;
    }): Promise<string | null> => {
      if (!smokeOpen) return null;
      try {
        const res = await fetch("/api/smoke-trials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            speakerLabel: smokeSelection.speakerLabel,
            setting: smokeSelection.setting,
            intended: smokeSelection.intended,
            ...payload,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            trial?: SmokeTrialRecord;
            trials?: SmokeTrialRecord[];
          };
          if (data.trials) setSmokeTrials(data.trials);
          return data.trial?.trialId ?? null;
        }
      } catch {
        // never block primary flow if logging fails
      }
      return null;
    },
    [smokeOpen, smokeSelection]
  );

  const sendAudioForTranscription = useCallback(async (blob: Blob) => {
    setPhase("transcribing");
    setTxError(null);
    setSaveError(null);
    setLastFailedTrialId(null);

    try {
      const formData = new FormData();
      const mime = blob.type || "audio/webm";
      const ext = mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : "webm";
      formData.append("audio", blob, `ravi-clip.${ext}`);
      formData.append("language", "ta-IN");
      formData.append("requestId", generateOperationId());

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        outcome: string;
        transcript: string | null;
        provider?: string;
        model?: string | null;
        elapsedMs?: number;
        errorMessage?: string;
        interpretation?: InterpretedUtterance | null;
      };

      if (data.outcome === "success" && data.transcript && data.interpretation) {
        setDraft({
          transcript: data.transcript,
          source: data.provider === "wispr" ? "wispr" : "sarvam",
          provider: data.provider,
          model: data.model,
          elapsedMs: data.elapsedMs,
          interpretation: data.interpretation,
          operationId: generateOperationId(),
        });
        setPhase("review");
        void logSmokeTrial({
          transcript: data.transcript,
          detectedPolarity: data.interpretation.polarity,
          provider: data.provider || "sarvam",
          model: data.model ?? null,
          elapsedMs: data.elapsedMs ?? null,
        });
        return;
      }

      const message =
        data.outcome === "missing_key"
          ? "key not set"
          : data.errorMessage || "Transcription failed. Please retry or use the sample transcript.";

      setTxError({
        outcome: data.outcome || "provider_error",
        message,
        provider: data.provider,
      });
      setPhase("error");
      const failedId = await logSmokeTrial({
        transcript: null,
        detectedPolarity: "failed",
        provider: data.provider || "sarvam",
        model: data.model ?? null,
        elapsedMs: data.elapsedMs ?? null,
        errorMessage: message,
      });
      setLastFailedTrialId(failedId);
    } catch {
      const msg = "Could not reach the server. Please retry or use the sample transcript.";
      setTxError({
        outcome: "provider_error",
        message: msg,
      });
      setPhase("error");
      const failedId = await logSmokeTrial({
        transcript: null,
        detectedPolarity: "failed",
        provider: "sarvam",
        errorMessage: msg,
      });
      setLastFailedTrialId(failedId);
    }
  }, [logSmokeTrial]);

  const stopTracks = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startRecording = async () => {
    setMicError(null);
    setTxError(null);
    setSaveError(null);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setMicError(
        "Microphone capture on mobile requires HTTPS or localhost. You can still tap 'Use Sample Transcript'."
      );
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError(
        "Microphone recording is not supported in this browser. Tap 'Use Sample Transcript' instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRecordingRef.current = false;

      const mimeType = pickRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopTracks();
        if (cancelledRecordingRef.current) {
          chunksRef.current = [];
          setPhase("idle");
          return;
        }
        const recordedMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        chunksRef.current = [];
        setAudioBlob(blob);
        setAudioUrl((prev) => {
          revokeAudioUrl(prev);
          return URL.createObjectURL(blob);
        });
        void sendAudioForTranscription(blob);
      };

      recorder.start();
      setElapsedSec(0);
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopTracks();
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access or use 'Use Sample Transcript'."
          : "Could not start microphone recording. Please check permissions or use 'Use Sample Transcript'.";
      setMicError(msg);
      setPhase("idle");
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      cancelledRecordingRef.current = false;
      recorder.stop();
    }
  };

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      cancelledRecordingRef.current = true;
      recorder.stop();
    } else {
      stopTracks();
      setPhase("idle");
    }
  };

  const handleMicToggle = () => {
    if (phase === "recording") {
      stopRecording();
    } else if (phase !== "transcribing" && phase !== "saving") {
      void startRecording();
    }
  };

  const handleUseSampleTranscript = async () => {
    const wasError = phase === "error" || txError !== null;
    const failedTrialToMark = lastFailedTrialId;
    setMicError(null);
    setTxError(null);
    setSaveError(null);
    if (failedTrialToMark) {
      setLastFailedTrialId(null);
      fetch("/api/smoke-trials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_sample", trialId: failedTrialToMark }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { trials?: SmokeTrialRecord[] } | null) => {
          if (d?.trials) setSmokeTrials(d.trials);
        })
        .catch(() => {});
    }
    try {
      const res = await fetch("/api/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: SAMPLE_TRANSCRIPT }),
      });
      const data = (await res.json()) as {
        transcript: string;
        interpretation: InterpretedUtterance;
      };
      setDraft({
        transcript: data.transcript,
        source: "sample",
        interpretation: data.interpretation,
        operationId: generateOperationId(),
        switchedFromError: wasError,
      });
      setPhase("review");
    } catch {
      setTxError({
        outcome: "provider_error",
        message: "Failed to load sample transcript.",
      });
      setPhase("error");
    }
  };

  const handleClarifyChoice = (choice: "cannot_come" | "can_come") => {
    if (!draft) return;
    if (choice === "cannot_come") {
      setDraft({
        ...draft,
        source: draft.source === "sample" ? "sample" : "clarified",
        interpretation: {
          polarity: "cannot_come",
          action: "report_absence",
          serviceDate: "2026-11-30",
          shiftId: "S01",
          tamilPrompt:
            "நவம்பர் 30, 2026 காலை வெல்டிங் ஷிப்டுக்கு (8:00 AM – 12:00 PM) வர முடியாதுன்னு பதிவு செய்யலாமா?",
          englishPrompt:
            "Do you want to report that you can't come for the Morning Welding shift on November 30, 2026 (8:00 AM – 12:00 PM)?",
          reason: "Clarified by worker as cannot come.",
        },
      });
    } else {
      setDraft({
        ...draft,
        interpretation: {
          polarity: "can_come",
          action: "availability_only",
          serviceDate: "2026-11-30",
          shiftId: "S01",
          tamilPrompt:
            "நவம்பர் 30, 2026 காலை வெல்டிங் ஷிப்டுக்கு (8:00 AM – 12:00 PM) வர முடியும்னு சொன்னீங்க. நீங்க இந்த ஷிப்டில் தொடர்கிறீர்கள் — விடுப்பு எதுவும் பதிவு செய்யப்படவில்லை.",
          englishPrompt:
            "You said you can come for Morning Welding on November 30, 2026 (8:00 AM – 12:00 PM). No absence was recorded and you remain assigned.",
          reason: "Clarified by worker as can come.",
        },
      });
    }
  };

  const handleConfirmAbsence = async () => {
    if (!draft) return;
    setPhase("saving");
    setSaveError(null);

    try {
      const res = await fetch("/api/absence/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operationId: draft.operationId,
          transcript: draft.transcript,
          source: draft.source,
          expectedRevision: workerState.shift.revision,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        state?: RaviWorkerState;
      };

      if (data.state) {
        setWorkerState(data.state);
      }

      if (!res.ok || !data.ok) {
        setSaveError(data.message || "Could not save absence. Please check your shift status.");
        setPhase("review");
        return;
      }

      setDraft(null);
      setPhase("idle");
    } catch {
      setSaveError("Network error while saving. Refreshing status — please check before retrying.");
      await refreshWorkerState();
      setPhase("review");
    }
  };

  const handleCancelDraft = () => {
    setDraft(null);
    setTxError(null);
    setSaveError(null);
    setLastFailedTrialId(null);
    setAudioBlob(null);
    setAudioUrl((prev) => {
      revokeAudioUrl(prev);
      return null;
    });
    setPhase("idle");
  };

  const handleTryAgain = () => {
    setDraft(null);
    setTxError(null);
    setSaveError(null);
    setLastFailedTrialId(null);
    setAudioBlob(null);
    setAudioUrl((prev) => {
      revokeAudioUrl(prev);
      return null;
    });
    setPhase("idle");
    void startRecording();
  };

  const handleDeleteSmokeTrial = async (trialId: string) => {
    const res = await fetch(`/api/smoke-trials?trialId=${encodeURIComponent(trialId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { trials?: SmokeTrialRecord[] };
      if (data.trials) setSmokeTrials(data.trials);
    }
  };

  const handleClearSmokeTrials = async () => {
    const res = await fetch("/api/smoke-trials", { method: "DELETE" });
    if (res.ok) {
      setSmokeTrials([]);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        const next = (await res.json()) as RaviWorkerState;
        setWorkerState(next);
        setDraft(null);
        setTxError(null);
        setMicError(null);
        setSaveError(null);
        setAudioBlob(null);
        setAudioUrl((prev) => {
          revokeAudioUrl(prev);
          return null;
        });
        setPhase("idle");
      }
    } finally {
      setResetting(false);
    }
  };

  const receipt = workerState.receipt;
  const isAbsenceSaved = workerState.attendance?.status === "absent" && receipt !== null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-5 pb-10">
      <RoleNav active="ravi" />
      {/* Header: Worker identity, shop, demo date */}
      <header className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {workerState.shopName} · Worker Screen
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {workerState.worker.displayName}{" "}
              <span className="text-lg font-medium text-slate-500">(ரவி)</span>
            </h1>
          </div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            தமிழ் · Tamil
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            Today (Demo): {workerState.demoDateEn}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
            {workerState.demoDateTa}
          </span>
        </div>
      </header>

      {/* Assigned Shift Card */}
      <section
        aria-label="Today's shift"
        className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assigned Shift · {workerState.shift.shiftId}
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {workerState.shift.label}
            </h2>
            <p className="text-sm font-medium text-slate-600">
              {workerState.shift.labelTa}
            </p>
          </div>
          {workerState.shift.isAssignedToRavi ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <UserCheck className="h-3.5 w-3.5" />
              Assigned to Ravi
            </span>
          ) : workerState.shift.assignedWorkerName ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Covered by {workerState.shift.assignedWorkerName}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-300">
              Open for Cover
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm text-slate-700">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="h-4 w-4 text-slate-400" />
            Nov 30, 2026
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Clock className="h-4 w-4 text-slate-400" />
            {workerState.shift.timeRangeLabel}
          </span>
        </div>

        {/* Live DB counts for immediate verification */}
        <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
          <span>
            Absences recorded:{" "}
            <strong className="text-slate-900">{workerState.counts.absences}</strong>
          </span>
          <span>
            Open shifts:{" "}
            <strong className="text-slate-900">{workerState.counts.openShifts}</strong>
          </span>
        </div>
      </section>

      {/* Committed Absence Receipt (persists across tabs and page refresh) */}
      {isAbsenceSaved && receipt && (
        <section
          aria-label="Confirmed absence receipt"
          className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Receipt · விடுப்பு பதிவு செய்யப்பட்டது
              </p>
              <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                Absence Saved &amp; Shift Open for Cover
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                நவம்பர் 30, 2026 காலை வெல்டிங் ஷிப்டுக்கு வர முடியாது என்று பதிவு செய்யப்பட்டு, மாற்று பணியாளருக்கு திறக்கப்பட்டது.
              </p>

              <dl className="mt-3 space-y-1.5 rounded-xl bg-white p-3 text-sm ring-1 ring-emerald-200">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Worker</dt>
                  <dd className="font-semibold text-slate-900">
                    {receipt.workerName} ({receipt.workerId})
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Date</dt>
                  <dd className="font-semibold text-slate-900">
                    {receipt.dateDisplay} ({receipt.serviceDate})
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Shift</dt>
                  <dd className="font-semibold text-slate-900">
                    {receipt.shiftLabel} ({receipt.timeRange})
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Shift status</dt>
                  <dd
                    className={`font-semibold ${
                      workerState.shift.assignedWorkerName
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {workerState.shift.assignedWorkerName
                      ? `Covered by ${workerState.shift.assignedWorkerName}`
                      : "Open for cover"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Fill request</dt>
                  <dd className="font-mono text-xs text-slate-700">{receipt.requestId}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Receipt ID</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">
                    {receipt.operationId}
                  </dd>
                </div>
              </dl>

              {receipt.transcript && (
                <div className="mt-3 rounded-xl bg-white/80 p-2.5 text-xs text-slate-700 ring-1 ring-emerald-200">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold uppercase tracking-wide text-slate-500">
                      Transcript
                    </span>
                    {receipt.source === "sample" && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        sample transcript
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-medium text-slate-900">{receipt.transcript}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Voice Controls & Sample Transcript Button */}
      {!isAbsenceSaved && (
        <section
          aria-label="Voice reporting controls"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
        >
          <div className="mb-3 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-600">
              Voice input ({workerState.sttProvider === "wispr" ? "Wispr" : "Sarvam"})
            </span>
            {workerState.sttKeyConfigured ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Key configured
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900 ring-1 ring-amber-300">
                key not set
              </span>
            )}
          </div>

          <div className="flex items-stretch gap-3">
            {/* Big Mic Button: tap once to start, tap again to stop */}
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={phase === "transcribing" || phase === "saving"}
              aria-pressed={phase === "recording"}
              className={`flex min-h-24 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-center font-bold shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                phase === "recording"
                  ? "bg-red-600 text-white ring-4 ring-red-200"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {phase === "recording" ? (
                <>
                  <span className="inline-flex items-center gap-2">
                    <Square className="h-6 w-6 fill-current" />
                    <span className="text-base">நிறுத்து · Tap to Stop</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-700/80 px-2.5 py-0.5 text-xs font-mono">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                    Recording {formatSeconds(elapsedSec)}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-7 w-7" />
                  <span className="text-base leading-tight">பேசுங்கள்</span>
                  <span className="text-xs font-medium text-indigo-100">
                    Tap once to record
                  </span>
                </>
              )}
            </button>

            {/* Sample Transcript Button beside the mic — always available */}
            <button
              type="button"
              onClick={handleUseSampleTranscript}
              disabled={phase === "recording" || phase === "transcribing" || phase === "saving"}
              className="flex min-h-24 w-36 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-300 bg-slate-50 px-3 py-3 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-5 w-5 text-slate-600" />
              <span className="leading-tight">Use Sample Transcript</span>
            </button>
          </div>

          {phase === "recording" && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={cancelRecording}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
                Cancel Recording
              </button>
            </div>
          )}

          {phase === "idle" && (
            <p className="mt-3 text-center text-xs text-slate-500">
              எ.கா: &ldquo;இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது&rdquo;
            </p>
          )}

          {micError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{micError}</span>
            </div>
          )}
        </section>
      )}

      {/* Recorded Audio Playback (shown whenever a clip was recorded and not yet dismissed) */}
      {!isAbsenceSaved && audioUrl && phase !== "recording" && (
        <section
          aria-label="Recorded audio playback"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Your Recording · Playback
          </p>
          <audio controls src={audioUrl} className="w-full" />
        </section>
      )}

      {/* Transcribing state */}
      {!isAbsenceSaved && phase === "transcribing" && (
        <section
          aria-live="polite"
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
              <div>
                <p className="font-semibold text-slate-900">
                  Checking what you said…
                </p>
                <p className="text-xs text-slate-500">
                  Sending recording to Sarvam speech-to-text
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancelDraft}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Transcription Error / Missing Key state */}
      {!isAbsenceSaved && phase === "error" && txError && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p className="text-sm font-bold text-rose-900">
                {txError.outcome === "missing_key"
                  ? "Sarvam transcription unavailable"
                  : "Transcription failed"}
              </p>
              <p className="mt-1 text-base font-semibold text-rose-800">
                {txError.message}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {audioBlob && (
              <button
                type="button"
                onClick={() => void sendAudioForTranscription(audioBlob)}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={handleUseSampleTranscript}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Use Sample Transcript
            </button>
          </div>
        </section>
      )}

      {/* Transcript & Confirmation / Clarification Screen */}
      {!isAbsenceSaved && (phase === "review" || phase === "saving") && draft && (
        <section
          aria-label="Transcript confirmation"
          className="rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-md"
        >
          {/* Transcript Header & Label */}
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Transcript
              </span>
              {draft.source === "sample" ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  sample transcript
                </span>
              ) : (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                  {draft.provider || "sarvam"}
                  {draft.model ? ` · ${draft.model}` : ""}
                  {typeof draft.elapsedMs === "number" ? ` · ${draft.elapsedMs}ms` : ""}
                </span>
              )}
            </div>
            {draft.switchedFromError && (
              <p className="mt-1.5 text-xs font-semibold text-amber-800">
                Switched to sample transcript after transcription error.
              </p>
            )}
            <p className="mt-2 text-base font-semibold text-slate-900 break-words">
              {draft.transcript}
            </p>
          </div>

          {/* Date and Shift summary */}
          <div className="mt-3 rounded-xl bg-indigo-50/70 p-3 text-sm text-indigo-950 ring-1 ring-indigo-100">
            <div className="font-bold">
              November 30, 2026 · Morning Welding (8:00 AM – 12:00 PM)
            </div>
            <div className="mt-0.5 text-xs text-indigo-800">
              நவம்பர் 30, 2026 · காலை வெல்டிங் ஷிப்ட்
            </div>
          </div>

          {/* Tamil Question */}
          <div className="mt-4">
            <p className="text-lg font-bold leading-snug text-slate-900">
              {draft.interpretation.tamilPrompt}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {draft.interpretation.englishPrompt}
            </p>
          </div>

          {saveError && (
            <div
              role="alert"
              className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200"
            >
              {saveError}
            </div>
          )}

          {/* Actions depend on interpretation polarity */}
          {draft.interpretation.polarity === "cannot_come" && (
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleConfirmAbsence}
                disabled={phase === "saving"}
                className="min-h-12 w-full rounded-xl bg-emerald-600 px-4 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {phase === "saving"
                  ? "Saving…"
                  : "உறுதி செய் · Confirm Absence"}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleTryAgain}
                  disabled={phase === "saving"}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                >
                  மீண்டும் பேசு · Try Again
                </button>
                <button
                  type="button"
                  onClick={handleCancelDraft}
                  disabled={phase === "saving"}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  ரத்து செய் · Cancel
                </button>
              </div>
            </div>
          )}

          {draft.interpretation.polarity === "unclear" && (
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleClarifyChoice("cannot_come")}
                className="min-h-12 w-full rounded-xl bg-amber-600 px-4 py-3 text-base font-bold text-white hover:bg-amber-700"
              >
                வர முடியாது · I can&apos;t come
              </button>
              <button
                type="button"
                onClick={() => handleClarifyChoice("can_come")}
                className="min-h-12 w-full rounded-xl bg-emerald-600 px-4 py-3 text-base font-bold text-white hover:bg-emerald-700"
              >
                வர முடியும் · I can come
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleTryAgain}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                >
                  மீண்டும் பேசு · Try Again
                </button>
                <button
                  type="button"
                  onClick={handleCancelDraft}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  ரத்து செய் · Cancel
                </button>
              </div>
            </div>
          )}

          {draft.interpretation.polarity === "can_come" && (
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCancelDraft}
                className="min-h-12 w-full rounded-xl bg-indigo-600 px-4 py-3 text-base font-bold text-white hover:bg-indigo-700"
              >
                சரி · Keep Me Assigned
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleTryAgain}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                >
                  மீண்டும் பேசு · Try Again
                </button>
                <button
                  type="button"
                  onClick={handleCancelDraft}
                  className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  ரத்து செய் · Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <SmokeTestPanel
        open={smokeOpen}
        onToggle={() => setSmokeOpen((prev) => !prev)}
        selection={smokeSelection}
        onSelectionChange={setSmokeSelection}
        trials={smokeTrials}
        onDeleteTrial={(id) => void handleDeleteSmokeTrial(id)}
        onClearTrials={() => void handleClearSmokeTrials()}
      />

      {/* Footer: Demo clock label + explicit demo reset for repeated tests */}
      <footer className="mt-auto flex items-center justify-between gap-2 px-1 pt-2 text-xs text-slate-500">
        <span>{workerState.demoClockLabel}</span>
        <button
          type="button"
          onClick={handleResetDemo}
          disabled={resetting}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {resetting ? "Resetting…" : "Reset Demo"}
        </button>
      </footer>
    </main>
  );
}
