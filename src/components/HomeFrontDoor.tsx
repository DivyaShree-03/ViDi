"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Globe,
  Mic,
  UserCheck,
} from "lucide-react";
import heroWorkerImg from "@/assets/hero-worker.jpg";
import StepCard from "@/components/ui/StepCard";
import VidiBadge from "@/components/ui/VidiBadge";
import VidiButton from "@/components/ui/VidiButton";
import {
  HOME_COPY,
  HOME_LOCALES,
  isHomeLocale,
  type HomeLocale,
  type HomeStepCard,
} from "@/lib/home-i18n";
import "./workshop-ledger.css";

const LANG_STORAGE_KEY = "vidi_lang";
const SPLASH_SEEN_KEY = "vidi_splash_seen";
const SPLASH_HOLD_MS = 800;
const SPLASH_FADE_MS = 200;

type SplashPhase = "visible" | "exiting" | "hidden";

function StepIcon({ kind }: { kind: HomeStepCard["key"] }) {
  if (kind === "speak") {
    return <Mic aria-hidden="true" className="h-5 w-5" />;
  }
  if (kind === "confirm") {
    return <ClipboardCheck aria-hidden="true" className="h-5 w-5" />;
  }
  return <UserCheck aria-hidden="true" className="h-5 w-5" />;
}

export default function HomeFrontDoor() {
  const [locale, setLocale] = useState<HomeLocale>("en");
  const [splashPhase, setSplashPhase] = useState<SplashPhase>("visible");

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
        localStorage.setItem(SPLASH_SEEN_KEY, "1");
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

    let alreadySeen = false;
    try {
      alreadySeen = localStorage.getItem(SPLASH_SEEN_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (prefersReducedMotion || alreadySeen) {
      document.documentElement.dataset.vidiSkipSplash = "1";
      setSplashPhase("hidden");
      return;
    }

    try {
      localStorage.setItem(SPLASH_SEEN_KEY, "1");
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
        <button
          type="button"
          className="wl-splash"
          data-exiting={splashPhase === "exiting" ? "true" : "false"}
          aria-label={`ViDi · ${copy.skipLabel}`}
          onClick={() => dismissSplash(true)}
        >
          <span className="flex items-center gap-3.5">
            <span className="wl-splash-mic" aria-hidden="true">
              <Mic className="h-6 w-6" />
            </span>
            <span
              aria-hidden="true"
              className="text-4xl font-extrabold tracking-tight text-[var(--vidi-ink)] md:text-5xl"
            >
              ViDi
            </span>
          </span>
        </button>
      )}

      <main
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-12 px-5 py-5 pb-14 outline-none md:gap-16 md:px-8 md:py-8 md:pb-16"
      >
        <header className="flex items-center justify-between gap-4">
          <span className="wl-wordmark">ViDi</span>

          <div className="wl-lang-picker">
            <Globe aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--vidi-muted)]" />
            <span aria-hidden="true" className="whitespace-nowrap">
              {copy.langName}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--vidi-muted)]"
            />
            <label htmlFor="wl-lang-select" className="sr-only">
              {copy.languageLabel}
            </label>
            <select
              id="wl-lang-select"
              value={locale}
              onChange={(e) => {
                const next = e.target.value;
                if (isHomeLocale(next)) {
                  handleLocaleChange(next);
                }
              }}
              className="wl-lang-native"
            >
              {HOME_LOCALES.map((item) => (
                <option key={item.code} value={item.code} lang={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Story Opening: Problem + Guide + Visual Proof */}
        <section className="grid grid-cols-1 gap-8 md:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.22fr)] lg:items-center lg:gap-14">
          <div className="wl-fade-in flex flex-col items-start">
            <h1 className="wl-headline">{copy.headline}</h1>
            <p className="wl-lead max-w-lg">{copy.lead}</p>

            <div className="mt-7 flex w-full flex-col items-start gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
              <VidiButton
                href="/worker/ravi"
                variant="primary"
                size="lg"
                className="w-full sm:w-auto"
              >
                <Mic aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>{copy.startDemo}</span>
              </VidiButton>
              <span className="text-sm font-medium text-[var(--vidi-muted)]">
                {copy.tryDuration}
              </span>
            </div>
          </div>

          <div className="wl-fade-in wl-delay-1 wl-hero-stage">
            <div className="wl-hero-glow" aria-hidden="true" />
            <div className="wl-hero-media">
              <Image
                src={heroWorkerImg}
                alt={copy.heroImageAlt}
                priority
                sizes="(min-width: 1024px) 55vw, (min-width: 768px) 92vw, 100vw"
                className="block h-full w-full object-cover object-top"
              />
            </div>

            <VidiBadge
              tone="green"
              className="wl-float-covered px-3.5 py-2 text-xs sm:text-sm"
            >
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{copy.coveredBadgeText}</span>
            </VidiBadge>

            <div className="wl-float-voice inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--vidi-ink)] sm:text-sm">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--vidi-indigo-soft)] text-[var(--vidi-indigo)]">
                <Mic aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              <span>“{copy.voiceBubbleText}”</span>
            </div>
          </div>
        </section>

        {/* Stakes line */}
        <p className="wl-fade-in wl-delay-2 flex items-center gap-3 rounded-[var(--vidi-radius)] border border-[var(--vidi-warm-border)] bg-[var(--vidi-warm-soft)] px-5 py-3.5 text-base font-semibold text-[var(--vidi-warm-ink)]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--vidi-warm)]"
          />
          <span>{copy.stakesLine}</span>
        </p>

        {/* ViDi's Simple Plan: Speak, Confirm, Covered */}
        <section
          aria-label={copy.stepsAriaLabel}
          className="wl-fade-in wl-delay-3 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5"
        >
          {copy.steps.map((step) => (
            <StepCard
              key={step.key}
              icon={<StepIcon kind={step.key} />}
              title={step.title}
              body={step.body}
            />
          ))}
        </section>

        {/* Win & Action: Role buttons + repeated Start the demo CTA */}
        <section
          aria-label={copy.rolesAriaLabel}
          className="wl-fade-in wl-delay-4 flex flex-col gap-6 rounded-[var(--vidi-radius)] border border-[var(--vidi-border)] bg-[var(--vidi-surface)] p-5 shadow-[var(--vidi-shadow)] md:p-6"
        >
          <div>
            <p className="mb-3.5 text-sm font-semibold text-[var(--vidi-muted)]">
              {copy.rolesHeading}
            </p>
            <nav aria-label={copy.rolesAriaLabel}>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {copy.roles.map((item) => (
                  <VidiButton
                    key={item.key}
                    href={item.href}
                    variant="secondary"
                    className="flex-col items-start gap-0.5 bg-[var(--vidi-paper)] px-4 py-2.5 text-left"
                  >
                    <span className="text-sm font-bold leading-snug">
                      {item.label}
                    </span>
                    <span className="text-xs font-normal leading-snug text-[var(--vidi-muted)]">
                      {item.role}
                    </span>
                  </VidiButton>
                ))}
              </div>
            </nav>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--vidi-border)] pt-5 sm:flex-row sm:items-center">
            <p className="text-base font-semibold text-[var(--vidi-ink)]">
              {copy.closingLine}
            </p>
            <VidiButton
              href="/worker/ravi"
              variant="primary"
              size="lg"
              className="w-full shrink-0 sm:w-auto"
            >
              <Mic aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span>{copy.startDemo}</span>
            </VidiButton>
          </div>
        </section>
      </main>
    </div>
  );
}
