import React from "react";
import Link from "next/link";

export type VidiButtonVariant = "primary" | "secondary" | "text";
export type VidiButtonSize = "md" | "lg";

const VARIANT_CLASSES: Record<VidiButtonVariant, string> = {
  primary:
    "bg-[#493ACC] text-white hover:bg-[#3D30AD] shadow-[var(--vidi-shadow)] border border-transparent",
  secondary:
    "bg-white text-[#24262B] border border-[#D9D6CF] hover:border-[#24262B] hover:bg-[#FAF8F5]",
  text:
    "bg-transparent text-[#555B65] border border-transparent hover:text-[#24262B] hover:underline underline-offset-4",
};

const SIZE_CLASSES: Record<VidiButtonSize, string> = {
  md: "min-h-[44px] px-4 py-2 text-sm font-semibold",
  lg: "min-h-[52px] px-7 py-3 text-base font-semibold",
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
    "inline-flex items-center justify-center gap-2.5 rounded-[var(--vidi-radius)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-55",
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
