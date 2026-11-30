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
import { isHomeLocale, type HomeLocale } from "@/lib/home-i18n";
import VidiBadge from "@/components/ui/VidiBadge";
import VidiButton from "@/components/ui/VidiButton";
import RoleNav, { type ActiveRoleTab } from "./RoleNav";

function generateOperationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `OP-${crypto.randomUUID()}`;
  }
  return `OP-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface ReplacementCopy {
  workerScreenLabel: string;
  preferredLanguagePrefix: string;
  noOfferTitle: string;
  noOfferBody: string;
  refresh: string;
  pendingOfferBadge: string;
  sampleBadge: string;
  hoursLabel: string;
  dateLabel: string;
  coveringForPrefix: string;
  acceptOffer: string;
  decline: string;
  saving: string;
  coverAcceptedBadge: string;
  acceptedTitle: string;
  acceptedNote: string;
  shiftLabel: string;
  declinedBadge: string;
  declinedTitle: string;
  declinedPrefix: string;
  resetDemo: string;
  resetting: string;
  morningWelding: string;
}

const REPLACEMENT_COPY: Record<HomeLocale, ReplacementCopy> = {
  en: {
    workerScreenLabel: "Worker Screen",
    preferredLanguagePrefix: "Preferred language",
    noOfferTitle: "No shift offer right now.",
    noOfferBody: "Your next offer will appear here.",
    refresh: "Refresh",
    pendingOfferBadge: "Pending offer",
    sampleBadge: "sample transcript",
    hoursLabel: "Hours",
    dateLabel: "Date",
    coveringForPrefix: "Covering for",
    acceptOffer: "Accept offer",
    decline: "Decline",
    saving: "Saving…",
    coverAcceptedBadge: "Cover accepted",
    acceptedTitle: "You are covering this shift",
    acceptedNote: "Scheduled cover is saved. Arrival still needs its own check-in.",
    shiftLabel: "Shift",
    declinedBadge: "Declined",
    declinedTitle: "Offer declined",
    declinedPrefix: "You declined",
    resetDemo: "Reset Demo",
    resetting: "Resetting…",
    morningWelding: "Morning welding",
  },
  ta: {
    workerScreenLabel: "பணியாளர் பக்கம்",
    preferredLanguagePrefix: "விருப்ப மொழி",
    noOfferTitle: "இப்போது ஷிப்ட் அழைப்பு எதுவும் இல்லை.",
    noOfferBody: "உங்கள் அடுத்த அழைப்பு இங்கே தோன்றும்.",
    refresh: "புதுப்பி",
    pendingOfferBadge: "பதில் காத்திருக்கிறது",
    sampleBadge: "மாதிரி உரை",
    hoursLabel: "நேரம்",
    dateLabel: "தேதி",
    coveringForPrefix: "பதிலாக",
    acceptOffer: "ஷிப்டை ஏற்கிறேன்",
    decline: "மறுக்கிறேன்",
    saving: "சேமிக்கிறது…",
    coverAcceptedBadge: "ஷிப்ட் ஏற்கப்பட்டது",
    acceptedTitle: "இந்த ஷிப்டை நீங்கள் ஏற்கிறீர்கள்",
    acceptedNote: "மாற்று ஷிப்ட் பதிவாகிவிட்டது. வேலைக்கு வரும்போது வருகை பதிவு செய்ய வேண்டும்.",
    shiftLabel: "ஷிப்ட்",
    declinedBadge: "மறுக்கப்பட்டது",
    declinedTitle: "அழைப்பு மறுக்கப்பட்டது",
    declinedPrefix: "நீங்கள் மறுத்தது:",
    resetDemo: "டெமோவை மீட்டமை",
    resetting: "மீட்டமைக்கிறது…",
    morningWelding: "காலை வெல்டிங்",
  },
  hi: {
    workerScreenLabel: "कर्मचारी स्क्रीन",
    preferredLanguagePrefix: "पसंदीदा भाषा",
    noOfferTitle: "अभी कोई शिफ्ट प्रस्ताव नहीं है।",
    noOfferBody: "आपका अगला प्रस्ताव यहाँ दिखेगा।",
    refresh: "रिफ्रेश",
    pendingOfferBadge: "प्रस्ताव लंबित",
    sampleBadge: "सैंपल ट्रांसक्रिप्ट",
    hoursLabel: "समय",
    dateLabel: "तारीख",
    coveringForPrefix: "इनकी जगह",
    acceptOffer: "प्रस्ताव स्वीकार करें",
    decline: "अस्वीकार करें",
    saving: "सहेजा जा रहा है…",
    coverAcceptedBadge: "कवर स्वीकृत",
    acceptedTitle: "आप यह शिफ्ट संभाल रहे हैं",
    acceptedNote: "कवर सहेजा गया है। आने पर चेक-इन अलग से करना होगा।",
    shiftLabel: "शिफ्ट",
    declinedBadge: "अस्वीकृत",
    declinedTitle: "प्रस्ताव अस्वीकृत",
    declinedPrefix: "आपने अस्वीकार किया:",
    resetDemo: "डेमो रीसेट करें",
    resetting: "रीसेट हो रहा है…",
    morningWelding: "सुबह की वेल्डिंग",
  },
};

function localizeShiftName(
  shiftId: string,
  fallback: string,
  lang: HomeLocale
): string {
  if (shiftId === "S01") {
    return REPLACEMENT_COPY[lang].morningWelding;
  }
  return fallback;
}

export default function ReplacementWorkerScreen({
  initialState,
  slug,
}: {
  initialState: ReplacementWorkerState;
  slug: string;
}) {
  const [state, setState] = useState<ReplacementWorkerState>(initialState);
  const [uiLang, setUiLang] = useState<HomeLocale>("en");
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

      let data: {
        ok?: boolean;
        message?: string;
        workerState?: ReplacementWorkerState;
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        // Non-JSON server error
      }

      if (data.workerState) {
        setState(data.workerState);
      } else if (res.ok) {
        await refreshState(false);
      }

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.message || "Could not save your reply. Shift is still open — try again."
        );
        setPendingOpId(generateOperationId());
        return;
      }

      setPendingOpId(generateOperationId());
    } catch {
      setErrorMsg("Could not save your reply. Shift is still open — try again.");
      await refreshState(false);
    } finally {
      setSubmitting(null);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        await refreshState(false);
      }
    } finally {
      setResetting(false);
    }
  };

  const copy = REPLACEMENT_COPY[uiLang];
  const offer = state.pendingOffer;
  const covering = state.coveringShift;
  const declinedOffer =
    !offer && !covering && state.latestOffer?.state === "declined"
      ? state.latestOffer
      : null;

  const isWorkerLangActiveUi =
    (state.worker.language === "Hindi" && uiLang === "hi") ||
    (state.worker.language === "Tamil" && uiLang === "ta");

  const languageBadgeText = isWorkerLangActiveUi
    ? uiLang === "hi"
      ? "हिन्दी"
      : "தமிழ்"
    : `${copy.preferredLanguagePrefix}: ${state.worker.language}`;

  const coveringForLine = (name: string) =>
    uiLang === "hi"
      ? `${name} की जगह`
      : uiLang === "ta"
        ? `${name}க்குப் பதிலாக`
        : `${copy.coveringForPrefix} ${name}`;

  return (
    <main
      lang={uiLang}
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-5 pb-10 md:max-w-xl"
    >
      <RoleNav active={activeTab} />

      {/* Header (white panel, subtle border) */}
      <header className="rounded-2xl border border-[#D9D6CF] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#555B65]">
              {state.shopName} · {copy.workerScreenLabel}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#24262B]">
              {state.worker.displayName}{" "}
              <span className="text-sm font-medium text-[#555B65]">
                ({state.worker.workerId})
              </span>
            </h1>
          </div>
          <VidiBadge tone="neutral">{languageBadgeText}</VidiBadge>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#555B65]">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF8F5] px-2.5 py-1 font-medium text-[#555B65] ring-1 ring-[#D9D6CF]">
            <Calendar className="h-3.5 w-3.5 text-[#555B65]" />
            {state.demoDateEn}
          </span>
        </div>
      </header>

      {/* Single predictable offer/status panel — always white card with subtle border */}
      {offer ? (
        <section
          aria-label={copy.pendingOfferBadge}
          className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <VidiBadge tone="amber">{copy.pendingOfferBadge}</VidiBadge>
              {offer.source === "sample" && (
                <VidiBadge tone="neutral" className="text-[10px]">
                  {copy.sampleBadge}
                </VidiBadge>
              )}
            </div>
            <span className="font-mono text-xs text-[#555B65]">{offer.offerId}</span>
          </div>

          <h2 className="mt-3 text-xl font-bold text-[#24262B]">
            {localizeShiftName(offer.shiftId, offer.shiftLabel, uiLang)}
          </h2>

          <p className="mt-1 text-sm font-semibold text-[#24262B]">
            {coveringForLine(offer.absentWorkerName)}
          </p>

          <dl className="mt-3 space-y-2 rounded-xl bg-[#FAF8F5] p-3 text-sm ring-1 ring-[#D9D6CF]">
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-[#555B65]">
                <Clock className="h-4 w-4 text-[#555B65]" />
                {copy.hoursLabel}
              </dt>
              <dd className="font-bold text-[#24262B]">{offer.timeRangeLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-[#555B65]">
                <Calendar className="h-4 w-4 text-[#555B65]" />
                {copy.dateLabel}
              </dt>
              <dd className="font-semibold text-[#24262B]">{offer.dateDisplay}</dd>
            </div>
          </dl>

          {/* Error placed directly beside the action while keeping shift open */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#F0C6C4] bg-[#FCEDEC] p-3 text-sm font-medium text-[#9A302F]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A302F]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3">
            <VidiButton
              variant="primary"
              size="lg"
              onClick={() => void handleReply("accept")}
              disabled={submitting !== null}
              className="w-full"
            >
              {submitting === "accept" ? copy.saving : copy.acceptOffer}
            </VidiButton>
            <VidiButton
              variant="secondary"
              size="lg"
              onClick={() => void handleReply("decline")}
              disabled={submitting !== null}
              className="w-full"
            >
              {submitting === "decline" ? copy.saving : copy.decline}
            </VidiButton>
          </div>
        </section>
      ) : covering ? (
        <section
          aria-label={copy.coverAcceptedBadge}
          className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#166047]" />
            <div className="min-w-0 flex-1">
              <VidiBadge tone="green">{copy.coverAcceptedBadge}</VidiBadge>
              <h2 className="mt-2 text-lg font-bold text-[#24262B]">
                {copy.acceptedTitle}
              </h2>
              <p className="mt-1 text-xs text-[#555B65]">{copy.acceptedNote}</p>

              <dl className="mt-3 space-y-1.5 rounded-xl bg-[#FAF8F5] p-3 text-sm ring-1 ring-[#D9D6CF]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#555B65]">{copy.shiftLabel}</dt>
                  <dd className="font-semibold text-[#24262B]">
                    {localizeShiftName(covering.shiftId, covering.label, uiLang)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#555B65]">{copy.hoursLabel}</dt>
                  <dd className="font-semibold text-[#24262B]">
                    {covering.timeRangeLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#555B65]">{copy.dateLabel}</dt>
                  <dd className="font-semibold text-[#24262B]">
                    {covering.dateDisplay}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#555B65]">{copy.coveringForPrefix}</dt>
                  <dd className="font-semibold text-[#24262B]">
                    {covering.coveringForName}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      ) : declinedOffer ? (
        <section
          aria-label={copy.declinedTitle}
          className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#555B65]" />
              <div>
                <VidiBadge tone="neutral">{copy.declinedBadge}</VidiBadge>
                <h2 className="mt-2 text-base font-bold text-[#24262B]">
                  {copy.declinedTitle}
                </h2>
                <p className="mt-1 text-sm text-[#555B65]">
                  {copy.declinedPrefix}{" "}
                  {localizeShiftName(
                    declinedOffer.shiftId,
                    declinedOffer.shiftLabel,
                    uiLang
                  )}{" "}
                  ({declinedOffer.timeRangeLabel}).
                </p>
              </div>
            </div>
            <VidiButton
              variant="secondary"
              onClick={() => void refreshState(true)}
              disabled={refreshing}
              className="shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>{copy.refresh}</span>
            </VidiButton>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#D9D6CF] bg-white p-5 shadow-sm">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-[#24262B]">
                {copy.noOfferTitle}
              </h2>
              <p className="mt-1 text-sm text-[#555B65]">{copy.noOfferBody}</p>
            </div>
            <VidiButton
              variant="secondary"
              onClick={() => void refreshState(true)}
              disabled={refreshing}
              className="w-full shrink-0 sm:w-auto"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>{copy.refresh}</span>
            </VidiButton>
          </div>
        </section>
      )}

      <footer className="mt-auto flex items-center justify-between gap-2 px-1 pt-2 text-xs text-[#555B65]">
        <span>{state.demoClockLabel}</span>
        <button
          type="button"
          onClick={handleResetDemo}
          disabled={resetting}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#555B65] hover:bg-[#F2F0EC] hover:text-[#24262B] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {resetting ? copy.resetting : copy.resetDemo}
        </button>
      </footer>
    </main>
  );
}
