"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import {
  HOME_LOCALES,
  isHomeLocale,
  type HomeLocale,
} from "@/lib/home-i18n";

const FONT_BY_LOCALE: Record<HomeLocale, string> = {
  en: "var(--font-noto-sans), system-ui, sans-serif",
  ta: "var(--font-noto-sans-tamil), var(--font-noto-sans), system-ui, sans-serif",
  hi: "var(--font-noto-sans-devanagari), var(--font-noto-sans), system-ui, sans-serif",
};

export interface LanguagePickerProps {
  locale: HomeLocale;
  accessibleName: string;
  onChange: (next: HomeLocale) => void;
}

export default function LanguagePicker({
  locale,
  accessibleName,
  onChange,
}: LanguagePickerProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      HOME_LOCALES.findIndex((item) => item.code === locale)
    )
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setIsMobile(mq.matches);
      if (mq.matches) {
        setOpen(false);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Close desktop menu on outside click
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  // Focus active option when menu opens or activeIndex changes
  useEffect(() => {
    if (!open) return;
    const target = optionRefs.current[activeIndex];
    if (target) {
      target.focus();
    }
  }, [open, activeIndex]);

  const currentItem =
    HOME_LOCALES.find((item) => item.code === locale) ?? HOME_LOCALES[0];

  const openMenu = useCallback(
    (initialIndex?: number) => {
      const selectedIdx = Math.max(
        0,
        HOME_LOCALES.findIndex((item) => item.code === locale)
      );
      setActiveIndex(initialIndex ?? selectedIdx);
      setOpen(true);
    },
    [locale]
  );

  const closeMenu = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const selectLocale = useCallback(
    (code: HomeLocale) => {
      onChange(code);
      closeMenu(true);
    },
    [onChange, closeMenu]
  );

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((prev) => (prev + 1) % HOME_LOCALES.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex(
          (prev) => (prev - 1 + HOME_LOCALES.length) % HOME_LOCALES.length
        );
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      closeMenu(true);
    }
  };

  const handleOptionKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((index + 1) % HOME_LOCALES.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((index - 1 + HOME_LOCALES.length) % HOME_LOCALES.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(HOME_LOCALES.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectLocale(HOME_LOCALES[index].code);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  if (isMobile) {
    return (
      <div className="wl-lang-picker wl-lang-picker-native">
        <Globe
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[#4B505B]"
          strokeWidth={1.75}
        />
        <span
          aria-hidden="true"
          lang={currentItem.code}
          style={{ fontFamily: FONT_BY_LOCALE[currentItem.code] }}
          className="flex-1 text-center text-[15px] font-medium leading-[1.35] text-[#1F2229]"
        >
          {currentItem.label}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[#4B505B]"
          strokeWidth={1.75}
        />
        <select
          id="wl-lang-select"
          aria-label={accessibleName}
          value={locale}
          onChange={(e) => {
            const next = e.target.value;
            if (isHomeLocale(next)) {
              onChange(next);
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
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        ref={triggerRef}
        id="wl-lang-select"
        type="button"
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="wl-lang-listbox"
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className="wl-lang-picker"
      >
        <Globe
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[#4B505B]"
          strokeWidth={1.75}
        />
        <span
          lang={currentItem.code}
          style={{ fontFamily: FONT_BY_LOCALE[currentItem.code] }}
          className="flex-1 text-center text-[15px] font-medium leading-[1.35] text-[#1F2229]"
        >
          {currentItem.label}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#4B505B] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <div
          id="wl-lang-listbox"
          role="listbox"
          aria-label={accessibleName}
          className="wl-lang-menu"
        >
          {HOME_LOCALES.map((item, idx) => {
            const selected = item.code === locale;
            return (
              <button
                key={item.code}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={selected}
                lang={item.code}
                tabIndex={activeIndex === idx ? 0 : -1}
                onClick={() => selectLocale(item.code)}
                onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                style={{ fontFamily: FONT_BY_LOCALE[item.code] }}
                className={`wl-lang-option ${
                  selected ? "wl-lang-option-selected" : ""
                }`}
              >
                <span className="text-[15px] leading-[1.4]">{item.label}</span>
                {selected && (
                  <Check
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#4338CA]"
                    strokeWidth={2.25}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

