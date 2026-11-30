"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  HOME_COPY,
  HOME_LOCALES,
  isHomeLocale,
  type HomeLocale,
  type SpeechSetupStatus,
} from "@/lib/home-i18n";
import "./workshop-ledger.css";

const LANG_STORAGE_KEY = "vidi_lang";
const SPLASH_SESSION_KEY = "vidi_splash_seen";
const SPLASH_HOLD_MS = 1450;
const SPLASH_FADE_MS = 160;

type SplashPhase = "visible" | "exiting" | "hidden";

function StatusDot({ status }: { status: SpeechSetupStatus }) {
  const colorClass =
    status === "configured"
      ? "bg-emerald-600"
      : status === "missing"
        ? "bg-amber-600"
        : status === "error"
          ? "bg-stone-500"
          : "bg-indigo-500";

  return (
    <span
      aria-hidden="true"
      className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${colorClass}`}
    />
  );
}

export default function HomeFrontDoor() {
  const [locale, setLocale] = useState<HomeLocale>("en");
  const [splashPhase, setSplashPhase] = useState<SplashPhase>("visible");
  const [speechStatus, setSpeechStatus] = useState<SpeechSetupStatus>("loading");

  const mainRef = useRef<HTMLElement | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSplashTimers = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const dismissSplash = useCallback(
    (moveFocusToMain: boolean) => {
      clearSplashTimers();
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      setSplashPhase((prev) => {
        if (prev === "hidden") return "hidden";
        return "exiting";
      });
      fadeTimerRef.current = setTimeout(() => {
        document.documentElement.dataset.vidiSkipSplash = "1";
        setSplashPhase("hidden");
        if (moveFocusToMain) {
          mainRef.current?.focus();
        }
      }, SPLASH_FADE_MS);
    },
    [clearSplashTimers]
  );

  // Sync remembered language, splash-once-per-tab, and reduced motion on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (isHomeLocale(saved)) {
        setLocale(saved);
        document.documentElement.lang = HOME_COPY[saved].htmlLang;
        document.documentElement.dataset.vidiLang = saved;
        document.title = HOME_COPY[saved].pageTitle;
      } else {
        document.documentElement.lang = HOME_COPY.en.htmlLang;
        document.title = HOME_COPY.en.pageTitle;
      }
    } catch {
      // Ignore storage errors
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let alreadySeenInTab = false;
    try {
      alreadySeenInTab = sessionStorage.getItem(SPLASH_SESSION_KEY) === "1";
    } catch {
      alreadySeenInTab = false;
    }

    if (prefersReducedMotion || alreadySeenInTab) {
      document.documentElement.dataset.vidiSkipSplash = "1";
      setSplashPhase("hidden");
      return;
    }

    // Mark seen for this tab immediately so refresh or browser-back shows homepage directly
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }

    holdTimerRef.current = setTimeout(() => {
      const activeInsideSplash =
        typeof document !== "undefined" &&
        document.activeElement?.closest(".wl-splash") !== null;
      dismissSplash(activeInsideSplash);
    }, SPLASH_HOLD_MS);

    return () => {
      clearSplashTimers();
    };
  }, [clearSplashTimers, dismissSplash]);

  // Allow Escape key to skip while splash is visible
  useEffect(() => {
    if (splashPhase !== "visible") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismissSplash(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [splashPhase, dismissSplash]);

  // Read existing server-side speech key status without asking for mic access
  useEffect(() => {
    let cancelled = false;

    async function checkVoiceSetup() {
      try {
        const res = await fetch("/api/worker/ravi", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setSpeechStatus("error");
          return;
        }
        const data = (await res.json()) as { sttKeyConfigured?: unknown };
        if (typeof data.sttKeyConfigured !== "boolean") {
          if (!cancelled) setSpeechStatus("error");
          return;
        }
        if (!cancelled) {
          setSpeechStatus(data.sttKeyConfigured ? "configured" : "missing");
        }
      } catch {
        if (!cancelled) setSpeechStatus("error");
      }
    }

    void checkVoiceSetup();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLocaleChange = (nextLocale: HomeLocale) => {
    setLocale(nextLocale);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.lang = HOME_COPY[nextLocale].htmlLang;
    document.documentElement.dataset.vidiLang = nextLocale;
    document.title = HOME_COPY[nextLocale].pageTitle;
  };

  const copy = HOME_COPY[locale];

  return (
    <div className="wl-root" lang={copy.htmlLang}>
      {splashPhase !== "hidden" && (
        <div
          className="wl-splash"
          data-exiting={splashPhase === "exiting" ? "true" : "false"}
          role="region"
          aria-label={copy.splashAriaLabel}
        >
          <div className="mx-auto flex w-full max-w-4xl justify-end">
            <button
              id="wl-splash-skip"
              type="button"
              onClick={() => dismissSplash(true)}
              className="wl-splash-skip rounded-xl px-4 py-2 text-sm font-semibold"
              suppressHydrationWarning
            >
              {copy.skipLabel}
            </button>
          </div>

          <div className="mx-auto w-full max-w-xl py-8">
            <div className="wl-splash-wordmark flex items-baseline justify-between gap-4">
              <span className="text-4xl font-extrabold tracking-tight text-[#1F2229] md:text-5xl">
                ViDi
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#4B505B]">
                Demo shop
              </span>
            </div>

            <div className="wl-splash-rule my-4" aria-hidden="true" />

            <p
              id="wl-splash-line"
              className="wl-splash-wordmark text-xl font-semibold leading-relaxed text-[#1F2229] md:text-2xl"
              suppressHydrationWarning
            >
              {copy.splashLine}
            </p>
          </div>

          <div className="h-11" aria-hidden="true" />
        </div>
      )}

      <main
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-8 px-5 py-6 pb-12 outline-none md:px-8 md:py-10"
      >
        {/* Top bar: ViDi wordmark set against a fine horizontal rule + compact language switcher */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="wl-wordmark-row min-w-[110px] flex-1">
            <span className="wl-wordmark">ViDi</span>
            <span className="wl-header-rule" aria-hidden="true" />
          </div>

          <div
            role="group"
            aria-label={copy.languageNavLabel}
            className="flex flex-wrap items-center gap-1.5"
          >
            {HOME_LOCALES.map((item) => {
              const selected = locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  lang={item.code}
                  aria-pressed={selected}
                  onClick={() => handleLocaleChange(item.code)}
                  className={`wl-transition min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold leading-snug ${
                    selected
                      ? "border-[#1F2229] bg-[#1F2229] text-white"
                      : "border-[#D5CCBA] bg-white text-[#1F2229] hover:border-[#2B2F38]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Hero section: Headline, 1-sentence explanation, primary CTA + speech status */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4B505B]">
              {copy.eyebrow}
            </p>
            <h1 className="wl-headline max-w-3xl">{copy.headline}</h1>
            <p className="wl-lead max-w-2xl">{copy.lead}</p>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
            <Link
              href="/worker/ravi"
              className="wl-cta-primary inline-flex w-full items-center justify-center rounded-xl px-6 py-3 text-center text-base font-semibold leading-snug shadow-sm md:w-auto md:min-w-[220px]"
            >
              {copy.startDemo}
            </Link>

            <p
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 text-sm leading-relaxed text-[#4B505B] md:max-w-md"
            >
              <StatusDot status={speechStatus} />
              <span>{copy.speechStatus[speechStatus]}</span>
            </p>
          </div>
        </section>

        {/* Role shortcuts: 2x2 on phones, 1x4 row on desktop */}
        <section aria-label={copy.shortcutsHeading}>
          <nav aria-label={copy.shortcutsHeading}>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#4B505B]">
              {copy.shortcutsHeading}
            </p>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
              {copy.shortcuts.map((shortcut) => (
                <Link
                  key={shortcut.key}
                  href={shortcut.href}
                  className="wl-shortcut flex flex-col justify-center rounded-xl px-3.5 py-2.5 text-left"
                >
                  <span className="text-sm font-semibold leading-snug text-[#1F2229]">
                    {shortcut.name}
                  </span>
                  <span className="text-xs leading-snug text-[#4B505B]">
                    {shortcut.role}
                  </span>
                </Link>
              ))}
            </div>
          </nav>
        </section>

        {/* Three step cards: read-only explanation, stacked on mobile, 3-column on desktop */}
        <section aria-label={copy.cardsHeading}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {copy.cards.map((card) => (
              <article key={card.number} className="wl-card flex flex-col gap-2">
                <p className="text-xs font-semibold tracking-widest text-[#4B505B]">
                  {card.number}
                </p>
                <h2 className="text-lg font-bold leading-snug text-[#1F2229]">
                  {card.title}
                </h2>
                <p className="text-[16px] leading-[1.6] text-[#4B505B]">
                  {card.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Quiet note on live Tamil speech */}
        <footer className="border-t border-[#DDD6C7] pt-5 text-sm leading-relaxed text-[#4B505B]">
          {copy.voiceNote}
        </footer>
      </main>
    </div>
  );
}
