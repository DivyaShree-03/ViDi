import React from "react";
import Link from "next/link";

export type VidiButtonVariant = "primary" | "secondary";
export type VidiButtonSize = "md" | "lg";

const VARIANT_CLASSES: Record<VidiButtonVariant, string> = {
  primary:
    "bg-[var(--vidi-indigo)] text-white hover:bg-[var(--vidi-indigo-hover)] shadow-[var(--vidi-shadow)] border border-transparent",
  secondary:
    "bg-[var(--vidi-surface)] text-[var(--vidi-ink)] border border-[var(--vidi-border)] hover:border-[var(--vidi-indigo)] hover:text-[var(--vidi-indigo)]",
};

const SIZE_CLASSES: Record<VidiButtonSize, string> = {
  md: "min-h-[44px] px-4 py-2 text-sm font-semibold",
  lg: "min-h-[56px] px-7 py-3.5 text-[17px] font-semibold",
};

interface SharedProps {
  variant?: VidiButtonVariant;
  size?: VidiButtonSize;
  className?: string;
  children: React.ReactNode;
}

type LinkButtonProps = SharedProps & {
  href: string;
};

type NativeButtonProps = SharedProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type VidiButtonProps = LinkButtonProps | NativeButtonProps;

export default function VidiButton(props: VidiButtonProps) {
  const {
    variant = "primary",
    size = "md",
    className = "",
    children,
  } = props;

  const baseClasses = [
    "inline-flex items-center justify-center gap-2.5 rounded-[var(--vidi-radius)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vidi-indigo)] disabled:cursor-not-allowed disabled:opacity-55",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if ("href" in props && typeof props.href === "string") {
    return (
      <Link href={props.href} className={baseClasses}>
        {children}
      </Link>
    );
  }

  const {
    variant: _v,
    size: _s,
    className: _c,
    children: _ch,
    type = "button",
    ...rest
  } = props;
  void _v;
  void _s;
  void _c;
  void _ch;

  return (
    <button type={type} className={baseClasses} {...rest}>
      {children}
    </button>
  );
}

