import React from "react";

export type VidiBadgeTone = "indigo" | "amber" | "green" | "neutral";

const TONE_CLASSES: Record<VidiBadgeTone, string> = {
  indigo:
    "bg-[var(--vidi-indigo-soft)] text-[var(--vidi-indigo)] border-[var(--vidi-indigo-border)]",
  amber:
    "bg-[var(--vidi-warm-soft)] text-[var(--vidi-warm-ink)] border-[var(--vidi-warm-border)]",
  green:
    "bg-[var(--vidi-green-soft)] text-[var(--vidi-green-ink)] border-[var(--vidi-green-border)]",
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200",
};

export interface VidiBadgeProps {
  tone?: VidiBadgeTone;
  className?: string;
  children: React.ReactNode;
}

export default function VidiBadge({
  tone = "neutral",
  className = "",
  children,
}: VidiBadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-snug",
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}

