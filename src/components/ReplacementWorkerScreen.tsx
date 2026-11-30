"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { ReplacementWorkerState } from "@/lib/types";
import RoleNav, { type ActiveRoleTab } from "./RoleNav";

function generateOperationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `OP-${crypto.randomUUID()}`;
  }
  return `OP-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ReplacementWorkerScreen({
  initialState,
  slug,
}: {
  initialState: ReplacementWorkerState;
  slug: string;
}) {
  const [state, setState] = useState<ReplacementWorkerState>(initialState);
  const [submitting, setSubmitting] = useState<"accept" | "decline" | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [pendingOpId, setPendingOpId] = useState<string>(() => generateOperationId());

  const activeTab: ActiveRoleTab =
    state.worker.workerId === "W02"
      ? "meena"
      : state.worker.workerId === "W03"
        ? "arjun"
        : "ravi";

  const refreshState = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setRefreshing(true);
      try {
        const res = await fetch(`/api/worker/${encodeURIComponent(slug)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const next = (await res.json()) as ReplacementWorkerState;
          setState(next);
        }
      } finally {
        if (showSpinner) setRefreshing(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    const onFocus = () => {
      void refreshState(false);
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void refreshState(false);
    }, 4000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [refreshState]);

  const handleReply = async (decision: "accept" | "decline") => {
    if (!state.pendingOffer) return;
    setSubmitting(decision);
    setErrorMsg(null);
    const opId = pendingOpId;

    try {
      const res = await fetch(
        `/api/offers/${encodeURIComponent(state.pendingOffer.offerId)}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workerId: state.worker.workerId,
            decision,
            operationId: opId,
          }),
        }
      );

      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        workerState?: ReplacementWorkerState;
      };

      if (data.workerState) {
        setState(data.workerState);
      } else {
        await refreshState(false);
      }

      if (!res.ok || !data.ok) {
        setErrorMsg(data.message || "Could not submit reply.");
        setPendingOpId(generateOperationId());
        return;
      }

      setPendingOpId(generateOperationId());
    } catch {
      setErrorMsg("Network error while replying. Refreshing offer status.");
      await refreshState(false);
    } finally {
      setSubmitting(null);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        setErrorMsg(null);
        setPendingOpId(generateOperationId());
        await refreshState(false);
      }
    } finally {
      setResetting(false);
    }
  };

  const offer = state.pendingOffer;
  const covering = state.coveringShift;
  const declinedOffer =
    !offer && !covering && state.latestOffer?.state === "declined"
      ? state.latestOffer
      : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-5 pb-10">
      <RoleNav active={activeTab} />

      {/* Header */}
      <header className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {state.shopName} · Worker Screen
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {state.worker.displayName}{" "}
              <span className="text-sm font-medium text-slate-500">
                ({state.worker.workerId})
              </span>
            </h1>
          </div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            {state.worker.language}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {state.demoDateEn}
          </span>
          <button
            type="button"
            onClick={() => void refreshState(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Active Shift Cover Offer */}
      {offer && (
        <section
          aria-label="Shift cover offer"
          className="rounded-2xl border-2 border-indigo-400 bg-white p-4 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-800">
                Shift Cover Offer
              </span>
              {offer.source === "sample" && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                  sample transcript
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-slate-500">{offer.offerId}</span>
          </div>

          <h2 className="mt-3 text-xl font-bold text-slate-900">
            {offer.shiftLabel}
          </h2>
          {state.worker.language === "Tamil" && (
            <p className="text-sm font-medium text-slate-600">{offer.shiftLabelTa}</p>
          )}

          <dl className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-4 w-4 text-slate-400" />
                Date
              </dt>
              <dd className="font-bold text-slate-900">Monday, {offer.dateDisplay}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-slate-500">
                <Clock className="h-4 w-4 text-slate-400" />
                Hours
              </dt>
              <dd className="font-bold text-slate-900">{offer.timeRangeLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">Covering for</dt>
              <dd className="font-semibold text-slate-800">{offer.absentWorkerName}</dd>
            </div>
          </dl>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void handleReply("accept")}
              disabled={submitting !== null}
              className="min-h-12 rounded-xl bg-emerald-600 px-4 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting === "accept" ? "Saving…" : "Accept"}
            </button>
            <button
              type="button"
              onClick={() => void handleReply("decline")}
              disabled={submitting !== null}
              className="min-h-12 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting === "decline" ? "Saving…" : "Decline"}
            </button>
          </div>
        </section>
      )}

      {/* Accepted Cover Receipt (persists on refresh) */}
      {covering && (
        <section
          aria-label="Accepted cover receipt"
          className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Accepted Cover
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                You are covering this shift
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Scheduled cover is saved. Arrival still needs its own check-in.
              </p>

              <dl className="mt-3 space-y-1.5 rounded-xl bg-white p-3 text-sm ring-1 ring-emerald-200">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Shift</dt>
                  <dd className="font-semibold text-slate-900">{covering.label}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Date</dt>
                  <dd className="font-semibold text-slate-900">{covering.dateDisplay}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Hours</dt>
                  <dd className="font-semibold text-slate-900">{covering.timeRangeLabel}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Covering for</dt>
                  <dd className="font-semibold text-slate-900">{covering.coveringForName}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      {/* Declined State (persists on refresh) */}
      {declinedOffer && (
        <section
          aria-label="Declined offer status"
          className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Offer Declined</h2>
              <p className="mt-1 text-sm text-slate-600">
                You declined {declinedOffer.shiftLabel} on {declinedOffer.dateDisplay} (
                {declinedOffer.timeRangeLabel}).
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Empty / Idle State */}
      {!offer && !covering && !declinedOffer && (
        <section className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-base font-bold text-slate-900">
            No open shift offer for you right now.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Skills: {state.worker.skills.join(", ")} · Approved OT this week:{" "}
            {state.worker.priorOtMinutes} min
          </p>
        </section>
      )}

      <footer className="mt-auto flex items-center justify-between gap-2 px-1 pt-2 text-xs text-slate-500">
        <span>{state.demoClockLabel}</span>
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
