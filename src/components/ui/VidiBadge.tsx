import React from "react";

export type VidiBadgeTone = "indigo" | "amber" | "green" | "red" | "neutral";

const TONE_CLASSES: Record<VidiBadgeTone, string> = {
  indigo:
    "bg-[#EEEDFF] text-[#493ACC] border-[#D5D2FF]",
  amber:
    "bg-[#FFF1D6] text-[#774500] border-[#F3D79B]",
  green:
    "bg-[#E5F4EC] text-[#166047] border-[#BFE3CF]",
  red:
    "bg-[#FCEDEC] text-[#9A302F] border-[#F0C6C4]",
  neutral:
    "bg-[#F2F0EC] text-[#555B65] border-[#D9D6CF]",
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
