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
import type {
  OwnerDashboardState,
  OwnerRosterWorker,
  OwnerShiftRow,
} from "@/lib/types";
import { isHomeLocale, type HomeLocale } from "@/lib/home-i18n";
import VidiBadge from "@/components/ui/VidiBadge";
import VidiButton from "@/components/ui/VidiButton";
import RoleNav from "./RoleNav";

interface OwnerLabels {
  openShifts: string;
  absences: string;
  covered: string;
  waitingFor: (name: string) => string;
  needsOwner: string;
  coveredBy: (name: string) => string;
  assigned: string;
  pending: string;
  accepted: string;
  declined: string;
}

const OWNER_LABELS: Record<HomeLocale, OwnerLabels> = {
  en: {
    openShifts: "Open Shifts",
    absences: "Absences",
    covered: "Covered",
    waitingFor: (name) => `Waiting for ${name}`,
    needsOwner: "Open shift · needs owner",
    coveredBy: (name) => `Covered by ${name}`,
    assigned: "Assigned",
    pending: "Pending",
    accepted: "Accepted",
    declined: "Declined",
  },
  ta: {
    openShifts: "காலி ஷிப்டுகள்",
    absences: "விடுப்புகள்",
    covered: "நிரம்பியவை",
    waitingFor: (name) => `${name} பதிலுக்குக் காத்திருக்கிறது`,
    needsOwner: "காலி ஷிப்ட் · உரிமையாளர் முடிவு தேவை",
    coveredBy: (name) => `${name} கவர் செய்கிறார்`,
    assigned: "ஒதுக்கப்பட்டது",
    pending: "காத்திருக்கிறது",
    accepted: "ஏற்கப்பட்டது",
    declined: "மறுக்கப்பட்டது",
  },
  hi: {
    openShifts: "खाली शिफ्ट",
    absences: "छुट्टियाँ",
    covered: "भरी शिफ्ट",
    waitingFor: (name) => `${name} के जवाब का इंतज़ार`,
    needsOwner: "खाली शिफ्ट · मालिक का निर्णय चाहिए",
    coveredBy: (name) => `${name} ने शिफ्ट संभाली`,
    assigned: "सौंपा गया",
    pending: "लंबित",
    accepted: "स्वीकृत",
    declined: "अस्वीकृत",
  },
};

function getOfferTone(state: string): "amber" | "green" | "neutral" {
  if (state === "pending") return "amber";
  if (state === "accepted") return "green";
  return "neutral"; // declined, expired, invalidated stay slate
}

function getOfferLabel(state: string, labels: OwnerLabels): string {
  if (state === "pending") return labels.pending;
  if (state === "accepted") return labels.accepted;
  if (state === "declined") return labels.declined;
  return state;
}

function getWorkerCurrentStatus(
  worker: OwnerRosterWorker,
  shifts: OwnerShiftRow[]
): { label: string; toneClass: string } {
  const assignedShift = shifts.find((s) => s.assignedWorkerId === worker.workerId);
  if (assignedShift) {
    const lowerLabel = assignedShift.label.toLowerCase();
    if (assignedShift.originalWorkerId !== worker.workerId) {
      return {
        label: `Covering ${lowerLabel}`,
        toneClass: "text-[#166047]",
      };
    }
    return {
      label: `Assigned to ${lowerLabel}`,
      toneClass: "text-[#24262B]",
    };
  }

  const absentShift = shifts.find(
    (s) =>
      s.originalWorkerId === worker.workerId &&
      s.assignedWorkerId !== worker.workerId
  );
  if (absentShift) {
    return {
      label: `Reported absent (${absentShift.label.toLowerCase()})`,
      toneClass: "text-[#555B65]",
    };
  }

  for (const shift of shifts) {
    const pending = shift.offers.find(
      (o) => o.candidateId === worker.workerId && o.state === "pending"
    );
    if (pending) {
      return {
        label: `Waiting on offer (${shift.label.toLowerCase()})`,
        toneClass: "text-[#774500]",
      };
    }
  }

  for (const shift of shifts) {
    const declined = shift.offers.find(
      (o) => o.candidateId === worker.workerId && o.state === "declined"
    );
    if (declined) {
      return {
        label: `Declined ${shift.label.toLowerCase()} offer`,
        toneClass: "text-[#555B65]",
      };
    }
  }

  return {
    label: "Available — not assigned",
    toneClass: "text-[#555B65]",
  };
}

export default function OwnerScreen({
  initialState,
}: {
  initialState: OwnerDashboardState;
}) {
  const [state, setState] = useState<OwnerDashboardState>(initialState);
  const [uiLang, setUiLang] = useState<HomeLocale>("en");
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vidi_lang");
      if (isHomeLocale(saved)) {
        setUiLang(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  const labels = OWNER_LABELS[uiLang];

  // Unresolved (open) shifts always appear first on both mobile and desktop
  const sortedShifts = [...state.shifts].sort((a, b) => {
    const aOpen = a.assignedWorkerId === null ? 0 : 1;
    const bOpen = b.assignedWorkerId === null ? 0 : 1;
    if (aOpen !== bOpen) return aOpen - bOpen;
    return a.shiftId.localeCompare(b.shiftId);
  });

  return (
    <main
      lang={uiLang}
      className="flex min-h-dvh w-full flex-col gap-5 px-4 py-5 pb-10 sm:px-6 lg:px-12"
    >
      <RoleNav active="owner" />

      {/* Header (white card, subtle #D9D6CF border) */}
      <header className="rounded-2xl border border-[#D9D6CF] bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#555B65]">
              {state.shopName} · Owner Screen (O01)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#24262B]">
              Shift Coverage
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#555B65] ring-1 ring-[#D9D6CF]">
              <Calendar className="h-3.5 w-3.5 text-[#555B65]" />
              {state.demoDateEn}
            </span>
            <VidiButton
              variant="secondary"
              onClick={() => void refreshState(true)}
              disabled={refreshing}
              className="min-h-10 px-3 py-1.5 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </VidiButton>
          </div>
        </div>
      </header>

      {/* Summary Counts: Open Shifts first; all zeros charcoal; amber only when open > 0; green only when covered > 0; absences always charcoal */}
      <section
        aria-label="Shop summary counts"
        className="grid grid-cols-3 gap-3"
      >
        <div className="rounded-2xl border border-[#D9D6CF] bg-white p-4 text-center shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#555B65]">
            {labels.openShifts}
          </p>
          <p className="mt-1.5">
            {state.counts.openShifts > 0 ? (
              <span className="inline-block rounded-lg bg-[#FFF1D6] px-2.5 py-0.5 text-2xl font-extrabold text-[#774500]">
                {state.counts.openShifts}
              </span>
            ) : (
              <span className="text-2xl font-extrabold text-[#24262B]">
                {state.counts.openShifts}
              </span>
            )}
          </p>
        </div>
        <div className="rounded-2xl border border-[#D9D6CF] bg-white p-4 text-center shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#555B65]">
            {labels.absences}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#24262B]">
            {state.counts.absences}
          </p>
        </div>
        <div className="rounded-2xl border border-[#D9D6CF] bg-white p-4 text-center shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#555B65]">
            {labels.covered}
          </p>
          <p className="mt-1.5">
            {state.counts.covered > 0 ? (
              <span className="inline-block rounded-lg bg-[#E5F4EC] px-2.5 py-0.5 text-2xl font-extrabold text-[#166047]">
                {state.counts.covered}
              </span>
            ) : (
              <span className="text-2xl font-extrabold text-[#24262B]">
                {state.counts.covered}
              </span>
            )}
          </p>
        </div>
      </section>

      {/* Full desktop width: Shifts in left 2/3, Shop Roster in right 1/3 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Shifts & Live Coverage Status (white cards, semantic tint on status labels only) */}
        <section
          aria-label="Today's shifts"
          className="flex flex-col gap-4 lg:col-span-8"
        >
          {sortedShifts.map((shift) => {
            const isOpen = shift.assignedWorkerId === null;
            const isCoveredReplacement =
              shift.fillRequest?.state === "filled" &&
              shift.assignedWorkerName !== null;

            const openStatusLabel = shift.fillRequest?.pendingCandidateName
              ? labels.waitingFor(shift.fillRequest.pendingCandidateName)
              : labels.needsOwner;

            return (
              <article
                key={shift.shiftId}
                className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#555B65]">
                      {shift.shiftId} · Skill: {shift.requiredSkill}
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#24262B]">
                      {shift.label}
                    </h2>
                  </div>
                  {isOpen ? (
                    <VidiBadge tone="amber">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {openStatusLabel}
                    </VidiBadge>
                  ) : isCoveredReplacement && shift.assignedWorkerName ? (
                    <VidiBadge tone="green">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {labels.coveredBy(shift.assignedWorkerName)}
                    </VidiBadge>
                  ) : (
                    <VidiBadge tone="neutral">{labels.assigned}</VidiBadge>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-[#555B65]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#555B65]" />
                    {shift.dateDisplay}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#555B65]" />
                    {shift.timeRangeLabel}
                  </span>
                </div>

                <p className="mt-3 rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-semibold text-[#24262B] ring-1 ring-[#D9D6CF]">
                  {shift.statusHeadline}
                </p>

                {shift.fillRequest && (
                  <div className="mt-3 space-y-2 border-t border-[#D9D6CF]/70 pt-3 text-xs text-[#555B65]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <span>
                          Reported absent:{" "}
                          <strong className="text-[#24262B]">
                            {shift.fillRequest.absentWorkerName}
                          </strong>
                        </span>
                        {shift.fillRequest.source === "sample" && (
                          <VidiBadge tone="neutral" className="px-2 py-0.5 text-[10px]">
                            sample transcript
                          </VidiBadge>
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-[#555B65]">
                        {shift.fillRequest.requestId}
                      </span>
                    </div>

                    {shift.offers.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#24262B]">
                          Offer sequence:
                        </p>
                        {shift.offers.map((offer) => (
                          <div
                            key={offer.offerId}
                            className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-2.5 py-1.5"
                          >
                            <span className="font-medium text-[#24262B]">
                              #{offer.orderNumber} {offer.candidateName} (
                              {offer.candidateId})
                            </span>
                            <VidiBadge
                              tone={getOfferTone(offer.state)}
                              className="px-2.5 py-0.5 text-[11px]"
                            >
                              {getOfferLabel(offer.state, labels)}
                            </VidiBadge>
                          </div>
                        ))}
                      </div>
                    )}

                    {shift.fillRequest.state === "needs_owner" && (
                      <p className="rounded-lg border border-[#F3D79B] bg-[#FFF1D6] px-2.5 py-1.5 font-semibold text-[#774500]">
                        No eligible candidates remaining — owner decision needed.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Shop Roster (right 1/3 on desktop; after shifts on mobile) */}
        <section
          aria-label="Shop roster"
          className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#555B65]" />
            <h2 className="text-sm font-bold text-[#24262B]">
              Shop Roster (Nov 30, 2026)
            </h2>
          </div>

          <div className="mt-3 divide-y divide-[#D9D6CF]/60">
            {state.roster.map((w) => {
              const current = getWorkerCurrentStatus(w, state.shifts);
              return (
                <div
                  key={w.workerId}
                  className="flex items-start justify-between gap-2 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#24262B]">
                      {w.displayName}{" "}
                      <span className="font-mono font-normal text-[#555B65]">
                        ({w.workerId})
                      </span>
                    </p>
                    <p className={`mt-0.5 font-semibold ${current.toneClass}`}>
                      {current.label}
                    </p>
                    <p className="mt-0.5 text-[#555B65]">
                      Skills: {w.skills.join(", ")}
                    </p>
                    <p className="mt-0.5 text-[#555B65]">
                      Availability window: {w.availabilityLabel}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#FAF8F5] px-2 py-1 font-semibold text-[#555B65] ring-1 ring-[#D9D6CF]">
                    OT: {w.priorOtMinutes}m
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="mt-auto flex items-center justify-between gap-2 px-1 pt-2 text-xs text-[#555B65]">
        <span>{state.demoClockLabel}</span>
        <button
          type="button"
          onClick={handleResetDemo}
          disabled={resetting}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#555B65] hover:bg-[#F2F0EC] hover:text-[#24262B] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {resetting ? "Resetting…" : "Reset Demo"}
        </button>
      </footer>
    </main>
  );
}
