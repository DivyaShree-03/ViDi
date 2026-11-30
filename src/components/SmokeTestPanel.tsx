"use client";

import React, { useState } from "react";
import { ClipboardCheck, Copy, Trash2, Volume2, VolumeX, X } from "lucide-react";
import type { SmokeTrialRecord } from "@/lib/types";

export interface SmokeSelection {
  speakerLabel: string;
  setting: "quiet" | "noisy";
  intended: "cannot_come" | "can_come";
}

function summarizeGroup(items: SmokeTrialRecord[]) {
  return {
    total: items.length,
    correct: items.filter((t) => t.outcome === "correct").length,
    reversed: items.filter((t) => t.outcome === "reversed").length,
    unclear: items.filter((t) => t.outcome === "unclear").length,
    failed: items.filter((t) => t.outcome === "failed").length,
  };
}

function outcomeBadge(outcome: SmokeTrialRecord["outcome"]) {
  switch (outcome) {
    case "correct":
      return "bg-emerald-100 text-emerald-800 ring-emerald-300";
    case "reversed":
      return "bg-red-100 text-red-900 ring-red-400";
    case "unclear":
      return "bg-amber-100 text-amber-900 ring-amber-300";
    default:
      return "bg-rose-100 text-rose-900 ring-rose-300";
  }
}

export default function SmokeTestPanel({
  open,
  onToggle,
  selection,
  onSelectionChange,
  trials,
  onDeleteTrial,
  onClearTrials,
}: {
  open: boolean;
  onToggle: () => void;
  selection: SmokeSelection;
  onSelectionChange: (next: SmokeSelection) => void;
  trials: SmokeTrialRecord[];
  onDeleteTrial: (trialId: string) => void;
  onClearTrials: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const quietTrials = trials.filter((t) => t.setting === "quiet");
  const noisyTrials = trials.filter((t) => t.setting === "noisy");
  const quiet = summarizeGroup(quietTrials);
  const noisy = summarizeGroup(noisyTrials);

  const handleCopySummary = async () => {
    const lines = [
      `# 12-Clip Tamil Voice Check (Sarvam)`,
      `- Quiet (${quiet.total}/6): ${quiet.correct} correct, ${quiet.reversed} reversed, ${quiet.unclear} unclear, ${quiet.failed} failed`,
      `- Noisy (${noisy.total}/6): ${noisy.correct} correct, ${noisy.reversed} reversed, ${noisy.unclear} unclear, ${noisy.failed} failed`,
      ``,
      `| # | Speaker | Setting | Intended | Detected | Outcome | Transcript / Error |`,
      `|---|---|---|---|---|---|---|`,
      ...trials.map(
        (t, idx) =>
          `| ${idx + 1} | ${t.speakerLabel} | ${t.setting} | ${t.intended} | ${t.detectedPolarity} | ${t.outcome}${t.switchedToSample ? " (switched to sample)" : ""} | ${(t.transcript || t.errorMessage || "").replace(/\|/g, "/")} |`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label="12-clip live voice check"
      className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
          <ClipboardCheck className="h-4 w-4 text-indigo-600" />
          12-Clip Voice Check ({trials.length}/12)
        </span>
        <span className="text-[11px] font-semibold text-indigo-700">
          {open ? "Hide" : "Open"}
        </span>
      </button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
          <p className="text-[11px] text-slate-600">
            Select speaker, setting, and intended meaning <strong>before</strong> recording.
            Each live recording on Ravi&apos;s mic logs here automatically. Tap{" "}
            <strong>Cancel</strong> after checking so the roster stays unchanged.
          </p>

          {/* Pre-recording metadata */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Speaker
              </label>
              <select
                value={selection.speakerLabel}
                onChange={(e) =>
                  onSelectionChange({ ...selection, speakerLabel: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="Speaker 1">Speaker 1</option>
                <option value="Speaker 2">Speaker 2</option>
                <option value="Speaker 3">Speaker 3</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Setting
              </label>
              <select
                value={selection.setting}
                onChange={(e) =>
                  onSelectionChange({
                    ...selection,
                    setting: e.target.value === "noisy" ? "noisy" : "quiet",
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="quiet">Quiet</option>
                <option value="noisy">Noisy</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">
                Intended
              </label>
              <select
                value={selection.intended}
                onChange={(e) =>
                  onSelectionChange({
                    ...selection,
                    intended: e.target.value === "can_come" ? "can_come" : "cannot_come",
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="cannot_come">Can&apos;t come</option>
                <option value="can_come">Can come</option>
              </select>
            </div>
          </div>

          {/* Separate Quiet vs Noisy counts */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="inline-flex items-center gap-1">
                  <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                  Quiet
                </span>
                <span>{quiet.total}/6</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600">
                Correct: <strong>{quiet.correct}</strong> · Reversed:{" "}
                <strong className={quiet.reversed > 0 ? "text-red-700" : ""}>
                  {quiet.reversed}
                </strong>
              </p>
              <p className="text-[11px] text-slate-600">
                Unclear: <strong>{quiet.unclear}</strong> · Failed:{" "}
                <strong>{quiet.failed}</strong>
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="h-3.5 w-3.5 text-slate-500" />
                  Noisy
                </span>
                <span>{noisy.total}/6</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600">
                Correct: <strong>{noisy.correct}</strong> · Reversed:{" "}
                <strong className={noisy.reversed > 0 ? "text-red-700" : ""}>
                  {noisy.reversed}
                </strong>
              </p>
              <p className="text-[11px] text-slate-600">
                Unclear: <strong>{noisy.unclear}</strong> · Failed:{" "}
                <strong>{noisy.failed}</strong>
              </p>
            </div>
          </div>

          {/* Recorded Trials Comparison List */}
          {trials.length > 0 && (
            <div className="space-y-2">
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
                {trials.map((t, index) => (
                  <div
                    key={t.trialId}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        #{index + 1} · {t.speakerLabel} · {t.setting}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${outcomeBadge(
                            t.outcome
                          )}`}
                        >
                          {t.outcome}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteTrial(t.trialId)}
                          aria-label={`Remove trial ${index + 1}`}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-600">
                      Meant:{" "}
                      <strong className="text-slate-900">
                        {t.intended === "cannot_come" ? "Can't come" : "Can come"}
                      </strong>{" "}
                      · Screen:{" "}
                      <strong className="text-slate-900">
                        {t.detectedPolarity === "cannot_come"
                          ? "Can't come"
                          : t.detectedPolarity === "can_come"
                            ? "Can come"
                            : t.detectedPolarity === "unclear"
                              ? "Unclear"
                              : "Failed"}
                      </strong>
                      {t.switchedToSample && (
                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          switched to sample
                        </span>
                      )}
                    </p>

                    <p className="mt-1 break-words text-[11px] text-slate-800">
                      {t.transcript || (
                        <span className="text-rose-700">
                          Error: {t.errorMessage || "Request failed"}
                        </span>
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied!" : "Copy Summary"}
                </button>
                <button
                  type="button"
                  onClick={onClearTrials}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Log
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
