"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import type { OwnerDashboardState } from "@/lib/types";
import RoleNav from "./RoleNav";

function offerStateBadge(state: string) {
  switch (state) {
    case "pending":
      return "bg-amber-100 text-amber-900 ring-amber-300";
    case "accepted":
      return "bg-emerald-100 text-emerald-900 ring-emerald-300";
    case "declined":
      return "bg-rose-100 text-rose-900 ring-rose-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

export default function OwnerScreen({
  initialState,
}: {
  initialState: OwnerDashboardState;
}) {
  const [state, setState] = useState<OwnerDashboardState>(initialState);
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);

  const refreshState = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch("/api/owner", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as OwnerDashboardState;
        setState(next);
      }
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  }, []);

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

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        await refreshState(false);
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 px-4 py-5 pb-10">
      <RoleNav active="owner" />

      {/* Header */}
      <header className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {state.shopName} · Owner Screen (O01)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Shift Coverage
            </h1>
          </div>
          <button
            type="button"
            onClick={() => void refreshState(true)}
            disabled={refreshing}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {state.demoDateEn}
          </span>
        </div>
      </header>

      {/* Counts */}
      <section aria-label="Shop summary counts" className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white p-3.5 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Absences
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {state.counts.absences}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Covered
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {state.counts.covered}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Open Shifts
          </p>
          <p
            className={`mt-1 text-2xl font-extrabold ${
              state.counts.openShifts > 0 ? "text-amber-700" : "text-slate-900"
            }`}
          >
            {state.counts.openShifts}
          </p>
        </div>
      </section>

      {/* Shifts & Live Coverage Status */}
      <section aria-label="Today's shifts" className="flex flex-col gap-3">
        {state.shifts.map((shift) => {
          const isOpen = shift.assignedWorkerId === null;
          const isCoveredReplacement =
            shift.fillRequest?.state === "filled" && shift.assignedWorkerName !== null;

          return (
            <article
              key={shift.shiftId}
              className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ${
                isOpen
                  ? "ring-2 ring-amber-400"
                  : isCoveredReplacement
                    ? "ring-2 ring-emerald-400"
                    : "ring-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {shift.shiftId} · Skill: {shift.requiredSkill}
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    {shift.label}
                  </h2>
                </div>
                {isOpen ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Open Gap
                  </span>
                ) : isCoveredReplacement ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Covered
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                    Assigned
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {shift.dateDisplay}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {shift.timeRangeLabel}
                </span>
              </div>

              {/* Exact requested status headline */}
              <div
                className={`mt-3 rounded-xl p-3 text-sm font-bold ${
                  isOpen
                    ? "bg-amber-50 text-amber-950 ring-1 ring-amber-200"
                    : isCoveredReplacement
                      ? "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200"
                      : "bg-slate-50 text-slate-800 ring-1 ring-slate-200"
                }`}
              >
                {shift.statusHeadline}
              </div>

              {shift.fillRequest && (
                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span>
                        Reported absent:{" "}
                        <strong className="text-slate-900">
                          {shift.fillRequest.absentWorkerName}
                        </strong>
                      </span>
                      {shift.fillRequest.source === "sample" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          sample transcript
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {shift.fillRequest.requestId}
                    </span>
                  </div>

                  {shift.offers.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-slate-700">Offer sequence:</p>
                      {shift.offers.map((offer) => (
                        <div
                          key={offer.offerId}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5"
                        >
                          <span className="font-medium text-slate-800">
                            #{offer.orderNumber} {offer.candidateName} ({offer.candidateId})
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ring-1 ${offerStateBadge(
                              offer.state
                            )}`}
                          >
                            {offer.state}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {shift.fillRequest.state === "needs_owner" && (
                    <p className="font-semibold text-rose-700">
                      No eligible candidates remaining — owner decision needed.
                    </p>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Shop Roster Reference */}
      <section
        aria-label="Shop roster"
        className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
      >
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900">
            Shop Roster (Nov 30, 2026)
          </h2>
        </div>

        <div className="mt-3 divide-y divide-slate-100">
          {state.roster.map((w) => (
            <div key={w.workerId} className="flex items-start justify-between gap-2 py-2.5 text-xs">
              <div>
                <p className="font-bold text-slate-900">
                  {w.displayName}{" "}
                  <span className="font-mono font-normal text-slate-500">
                    ({w.workerId})
                  </span>
                </p>
                <p className="mt-0.5 text-slate-600">
                  Skills: {w.skills.join(", ")} · Free: {w.availabilityLabel}
                </p>
                {w.assignedShiftLabel && (
                  <p className="mt-0.5 font-medium text-indigo-700">
                    On: {w.assignedShiftLabel}
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                OT: {w.priorOtMinutes}m
              </span>
            </div>
          ))}
        </div>
      </section>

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
