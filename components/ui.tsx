// Small shared UI pieces.

import type { ReactNode } from "react";
import type { Suspect } from "@/lib/types";
import { Icon, PortraitArt } from "./art";

/** Big, thumb-friendly button. */
export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const styles = {
    primary: "bg-gold text-ink active:bg-amber-300",
    ghost: "border border-line bg-panel text-white active:bg-line",
    danger: "bg-blood text-white active:bg-red-500",
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`min-h-14 rounded-2xl px-5 text-base font-semibold transition disabled:opacity-40 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

/** Portrait placeholder: a moody gradient circle with initials. */
export function Portrait({ suspect, size = 56 }: { suspect: Suspect; size?: number }) {
  return (
    <PortraitArt suspect={suspect} size={size} />
  );
}

export function Hearts({ lives, total = 3 }: { lives: number; total?: number }) {
  return (
    <span aria-label={`${lives} lives`} className="tracking-wider">
      {Array.from({ length: total }, (_, i) => (
        <Icon key={i} name="heart" className={`inline h-4 w-4 ${i < lives ? "text-blood" : "text-line"}`} />
      ))}
    </span>
  );
}
