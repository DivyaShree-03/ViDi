import React from "react";

export interface StepCardProps {
  icon: React.ReactNode;
  title: string;
  body: string;
}

export default function StepCard({ icon, title, body }: StepCardProps) {
  return (
    <article className="flex flex-col gap-3 rounded-[var(--vidi-radius)] border border-[var(--vidi-border)] bg-[var(--vidi-surface)] p-6 shadow-[var(--vidi-shadow)]">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--vidi-radius)] bg-[var(--vidi-indigo-soft)] text-[var(--vidi-indigo)]">
        {icon}
      </span>
      <h2 className="text-lg font-bold leading-snug text-[var(--vidi-ink)]">
        {title}
      </h2>
      <p className="text-[16px] leading-[1.6] text-[var(--vidi-muted)]">{body}</p>
    </article>
  );
}

